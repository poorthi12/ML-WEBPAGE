import os

from pymongo import MongoClient
from pymongo import ReturnDocument


MONGODB_URI = os.environ.get("MONGODB_URI")
MONGODB_DB = os.environ.get("MONGODB_DB", "portfolio")
MONGODB_COLLECTION = "visitor_counter"
COUNTER_ID = "portfolio"

if not MONGODB_URI:
    raise RuntimeError("MONGODB_URI is not configured")

mongo_client = MongoClient(
    MONGODB_URI,
    serverSelectionTimeoutMS=10000,
)
visitor_collection = mongo_client[MONGODB_DB][MONGODB_COLLECTION]


def initialize_visitor_store():
    visitor_collection.update_one(
        {"_id": COUNTER_ID},
        {"$setOnInsert": {"count": 0}},
        upsert=True,
    )


def record_visit(record=True):
    if record:
        result = visitor_collection.find_one_and_update(
            {"_id": COUNTER_ID},
            {"$inc": {"count": 1}},
            upsert=True,
            return_document=ReturnDocument.AFTER,
        )
        count = result["count"]
    else:
        document = visitor_collection.find_one({"_id": COUNTER_ID})
        count = document["count"] if document else 0

    return {
        "visitor_id": None,
        "count": count,
    }
