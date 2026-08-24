import {
    sendQuestion
} from "./api/chatApi.js";


import {
    createHeader,
    setStatus
} from "./ui/status.js";


import {
    createComposer,
    setupComposer
} from "./ui/composer.js";


import {
    createChat,
    addUserMessage,
    addThinkingMessage,
    removeThinkingMessage,
    addAssistantMessage
} from "./ui/chat.js";


const appHeader =
    document.getElementById(
        "appHeader"
    );


const chatArea =
    document.getElementById(
        "chatArea"
    );


const composerArea =
    document.getElementById(
        "composerArea"
    );


appHeader.innerHTML =
    createHeader();


chatArea.innerHTML =
    createChat();


composerArea.innerHTML =
    createComposer();


const composer =
    setupComposer(
        handleQuestion
    );


async function handleQuestion(
    question
) {

    composer.setDisabled(
        true
    );

    composer.clear();

    addUserMessage(
        question
    );

    setStatus(
        "analyzing"
    );

    addThinkingMessage();


    try {

        const result =
            await sendQuestion(
                question
            );

        removeThinkingMessage();

        addAssistantMessage(
            result
        );

        setStatus(
            "ready"
        );

    }

    catch (error) {

        console.error(
            error
        );

        removeThinkingMessage();

        addAssistantMessage({
            answer:
                "Unable to connect to AOI Agent. "
                + "Please check that the backend is running.",

            confidence: 0,

            sources: []
        });

        setStatus(
            "error"
        );

    }

    finally {

        composer.setDisabled(
            false
        );

        document
            .getElementById(
                "questionInput"
            )
            .focus();

    }

}