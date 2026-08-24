export function createHeader() {

    return `
        <div class="brand">

            <span class="brand-eyebrow">
                AOI AGENT
            </span>

            <h1 class="brand-title">
                AOI Agent
            </h1>

            <p class="brand-subtitle">
                Technical assistant for AOI inspection and analysis
            </p>

        </div>

        <div
            id="status"
            class="status"
        >

            <span
                id="statusDot"
                class="status-dot"
            ></span>

            <span id="statusText">
                Ready
            </span>

        </div>
    `;

}


export function setStatus(
    status
) {

    const statusText =
        document.getElementById(
            "statusText"
        );

    const statusDot =
        document.getElementById(
            "statusDot"
        );

    if (
        !statusText ||
        !statusDot
    ) {

        return;

    }


    if (status === "ready") {

        statusText.textContent =
            "Ready";

        statusDot.style.background =
            "var(--status-ready)";

    }


    if (status === "analyzing") {

        statusText.textContent =
            "Analyzing";

        statusDot.style.background =
            "#b8860b";

    }


    if (status === "error") {

        statusText.textContent =
            "Unavailable";

        statusDot.style.background =
            "#a64b4b";

    }

}