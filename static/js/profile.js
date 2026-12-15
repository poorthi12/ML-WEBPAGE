const profileBackButton = document.querySelector(".back-button");

profileBackButton?.addEventListener("click", (event) => {
    if (!document.referrer || window.history.length < 2) {
        return;
    }

    try {
        if (new URL(document.referrer).origin === window.location.origin) {
            event.preventDefault();
            window.history.back();
        }
    } catch {
        // Keep the home-page link as a fallback for an invalid referrer.
    }
});

const visitorCountElement = document.getElementById("visitorCount");
const visitIdKey = "portfolioVisitorId";
let visitorId = localStorage.getItem(visitIdKey);

if (!visitorId) {
    visitorId = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(visitIdKey, visitorId);
}

const initializeVisitorTracking = async () => {
    if (!visitorCountElement) {
        return;
    }

    try {
        const response = await fetch("/visitor-count", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ record_visit: true, visitor_id: visitorId })
        });
        if (!response.ok) {
            throw new Error("Visitor count request failed");
        }

        const data = await response.json();
        visitorCountElement.textContent = Number(data.count).toLocaleString();
    } catch (error) {
        console.error(error);
        visitorCountElement.textContent = "Unavailable";
    }
};

initializeVisitorTracking();
const biography = document.querySelector(".about-copy");
const biographyParagraphs = biography?.querySelectorAll("p");

if (biography && biographyParagraphs?.length) {
    let observer;
    let writingStarted = false;
    const typingDuration = 3870;

    const typeCharacters = () => {
        if (writingStarted) {
            return;
        }
        writingStarted = true;

        const characters = [];
        const paragraphs = Array.from(biographyParagraphs);
        const paragraphCharacters = paragraphs.map((paragraph) => Array.from(paragraph.textContent));
        const totalCharacters = paragraphCharacters.reduce((total, chars) => total + chars.filter((character) => !/\s/u.test(character)).length, 0);
        const delayPerCharacter = typingDuration / Math.max(totalCharacters - 1, 1);
        let characterIndex = 0;

        paragraphs.forEach((paragraph, paragraphIndex) => {
            const fragment = document.createDocumentFragment();

            for (const character of paragraphCharacters[paragraphIndex]) {
                if (/\s/u.test(character)) {
                    fragment.append(document.createTextNode(character));
                    continue;
                }

                const letter = document.createElement("span");
                letter.className = "bio-char";
                letter.textContent = character;
                letter.style.setProperty("--character-delay", `${Math.round(characterIndex * delayPerCharacter)}ms`);
                characters.push(letter);
                fragment.append(letter);
                characterIndex += 1;
            }

            paragraph.replaceChildren(fragment);
        });

        const finalCharacter = characters[characters.length - 1];
        finalCharacter?.classList.add("is-final-char");
        biography.addEventListener("animationend", (event) => {
            if (!event.pseudoElement && event.animationName === "bio-character-appear" && event.target.classList?.contains("is-final-char")) {
                biography.classList.remove("is-typing");
                biography.classList.add("is-complete");
            }
        });

        biography.classList.add("is-typing");
        document.body.classList.remove("bio-writing-pending");

        observer?.disconnect();
        window.removeEventListener("scroll", checkBioVisibility);
    };

    const checkBioVisibility = () => {
        if (window.scrollY <= 0) {
            return;
        }

        const bioBounds = biography.getBoundingClientRect();
        const isInView = bioBounds.top < window.innerHeight * 0.9 && bioBounds.bottom > 0;

        if (isInView) {
            typeCharacters();
        }
    };

    if ("IntersectionObserver" in window) {
        observer = new IntersectionObserver((entries) => {
            if (window.scrollY > 0 && entries.some((entry) => entry.isIntersecting)) {
                typeCharacters();
            }
        }, {
            threshold: 0.08,
            rootMargin: "0px 0px -12% 0px"
        });

        observer.observe(biography);
    }

    window.addEventListener("scroll", checkBioVisibility, { passive: true });
    if (window.scrollY > 0) {
        checkBioVisibility();
    }
}
