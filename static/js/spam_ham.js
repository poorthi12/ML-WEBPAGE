document.addEventListener("DOMContentLoaded", () => {
    const analyzeBtn = document.getElementById("analyzeBtn");
    const inputField = document.getElementById("userInput");
    const charCount = document.getElementById("charCount");
    const buttonText = document.getElementById("buttonText");
    const resultPanel = document.getElementById("resultPanel");
    const resultIcon = document.getElementById("resultIcon");
    const resultLabel = document.getElementById("resultLabel");
    const resultText = document.getElementById("resultText");
    const confidenceText = document.getElementById("confidenceText");

    const setResult = (type, label, message, confidence) => {
        document.body.classList.remove("result-spam", "result-ham");
        resultPanel.classList.add("is-visible");

        if (type) {
            document.body.classList.add(`result-${type}`);
            resultIcon.textContent = type === "spam" ? "!" : "\u2713";
            resultLabel.textContent = label;
            resultText.textContent = message;
            confidenceText.textContent = `${confidence}%`;
        } else {
            resultIcon.textContent = "!";
            resultLabel.textContent = label;
            resultText.textContent = message;
            confidenceText.textContent = "--";
        }
    };

    const analyzeMessage = async () => {
        const text = inputField.value.trim();

        if (!text) {
            setResult(null, "MESSAGE REQUIRED", "Paste an SMS message to analyze.");
            inputField.focus();
            return;
        }

        analyzeBtn.disabled = true;
        buttonText.textContent = "Analyzing...";

        try {
            const response = await fetch("/predict", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text })
            });
            const data = await response.json();

            if (!response.ok || data.error) {
                throw new Error(data.error || "The classifier could not complete the request.");
            }

            const isSpam = data.result.toLowerCase() === "spam";
            setResult(
                isSpam ? "spam" : "ham",
                isSpam ? "SPAM DETECTED" : "HAM DETECTED",
                isSpam ? "This message looks suspicious or promotional." : "This message appears legitimate.",
                data.confidence
            );
        } catch (error) {
            console.error(error);
            setResult(null, "ANALYSIS UNAVAILABLE", "Unable to reach the classifier. Please try again.");
        } finally {
            analyzeBtn.disabled = false;
            buttonText.textContent = "Analyze message";
        }
    };

    inputField.addEventListener("input", () => {
        charCount.textContent = `${inputField.value.length} / 1000`;
    });

    inputField.addEventListener("keydown", (event) => {
        if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
            analyzeMessage();
        }
    });

    analyzeBtn.addEventListener("click", analyzeMessage);

    document.querySelectorAll(".sample-message").forEach((sample) => {
        sample.addEventListener("click", async () => {
            const message = sample.dataset.message;
            inputField.value = message;
            charCount.textContent = `${message.length} / 1000`;
            inputField.focus();
            inputField.scrollIntoView({ behavior: "smooth", block: "center" });

            try {
                await navigator.clipboard.writeText(message);
                const copyLabel = sample.querySelector("i");
                copyLabel.textContent = "COPIED";
                setTimeout(() => {
                    copyLabel.textContent = "COPY";
                }, 1400);
            } catch (error) {
                console.error(error);
            }
        });
    });
});
