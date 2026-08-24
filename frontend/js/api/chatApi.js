const API_URL =
    "http://127.0.0.1:8000/chat";


// Kept for the lifetime of the page so the backend can recognize
// follow-up questions ("what about SMT-8?") as continuing the same
// conversation. It's just an opaque id - no personal data - and the
// backend hands back its own id on the first response in case this
// one wasn't set.
let sessionId = null;


export async function sendQuestion(
    question
) {

    const response = await fetch(
        API_URL,
        {
            method: "POST",

            headers: {
                "Content-Type":
                    "application/json"
            },

            body: JSON.stringify({
                question: question,
                session_id: sessionId
            })
        }
    );


    if (!response.ok) {

        throw new Error(
            "Unable to get a response from AOI Agent."
        );

    }


    const result =
        await response.json();

    if (result.session_id) {

        sessionId = result.session_id;

    }

    return result;

}
