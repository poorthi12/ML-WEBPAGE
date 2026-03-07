document.addEventListener("DOMContentLoaded", () => {

    const analyzeBtn = document.getElementById('analyzeBtn');
    const inputField = document.getElementById('userInput');
    const status = document.getElementById('statusOverlay');

    analyzeBtn.addEventListener('click', () => {

        const text = inputField.value.trim();

        if (!text) {
            status.innerText = "NO INPUT DETECTED";
            status.style.opacity = "1";
            return;
        }

        // Change this line in spam_ham.js
        fetch("/predict", {  // Use '/predict' instead of the full https link
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ text: text })
        })
        .then(res => res.json())
        .then(data => {

            if (data.error) {
                console.error("Backend error:", data.error);
                status.innerText = "MODEL ERROR";
                status.style.opacity = "1";
                return;
            }

            if (data.result && data.result.toLowerCase() === "spam") {
                triggerState('spam-alert', 'SYSTEM INFECTED: SPAM');
            } else {
                triggerState('ham-alert', 'SECURE: HAM');
            }

        })
        .catch(err => {
            console.error(err);
            status.innerText = "SERVER ERROR";
            status.style.opacity = "1";
        });

    });

});

function triggerState(className, message) {

    const body = document.body;
    const status = document.getElementById('statusOverlay');

    body.classList.add(className);
    status.innerText = message;
    status.style.opacity = "1";

    setTimeout(() => {
        body.classList.remove(className);
        status.innerText = "SYSTEM READY";
        status.style.opacity = "0.3";
    }, 2000);
}
// Add this at the bottom of spam_ham.js
const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('reveal');
        }
    });
}, { threshold: 0.1 });

document.querySelectorAll('.glass-image-card').forEach(card => {
    observer.observe(card);
});