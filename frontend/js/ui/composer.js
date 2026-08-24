export function createComposer() {

    return `
        <div class="composer">

            <textarea
                id="questionInput"
                placeholder="Ask AOI Agent something..."
                rows="1"
            ></textarea>

            <button
                id="sendButton"
                type="button"
            >
                Send
                <span class="send-arrow">
                    ↑
                </span>
            </button>

        </div>

        <div class="composer-help">

            <span>
                <kbd>Enter</kbd>
                to send
            </span>

            <span>
                <kbd>Shift</kbd>
                +
                <kbd>Enter</kbd>
                for new line
            </span>

        </div>

        <p class="disclaimer">

            AOI Agent can be mistaken and is still under testing.
            Please check important information.

        </p>
    `;

}


export function setupComposer(
    onSend
) {

    const input =
        document.getElementById(
            "questionInput"
        );

    const sendButton =
        document.getElementById(
            "sendButton"
        );


    function autoResize() {

        input.style.height = "auto";

        input.style.height =
            `${input.scrollHeight}px`;

    }


    async function handleSend() {

        const question =
            input.value.trim();

        if (!question) {

            return;

        }

        await onSend(question);

    }


    input.addEventListener(
        "input",
        autoResize
    );


    input.addEventListener(
        "keydown",
        async (event) => {

            if (
                event.key === "Enter" &&
                !event.shiftKey
            ) {

                event.preventDefault();

                await handleSend();

            }

        }
    );


    sendButton.addEventListener(
        "click",
        handleSend
    );


    return {

        clear() {

            input.value = "";

            input.style.height = "auto";

        },


        setDisabled(
            disabled
        ) {

            input.disabled =
                disabled;

            sendButton.disabled =
                disabled;

        }

    };

}