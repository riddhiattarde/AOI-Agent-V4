function getChatContent() {

    return document.querySelector(
        "#chatArea .chat-content"
    );

}


function scrollToBottom() {

    const chatArea =
        document.getElementById(
            "chatArea"
        );

    chatArea.scrollTo({
        top: chatArea.scrollHeight,
        behavior: "smooth"
    });

}


export function createChat() {

    return `
        <div class="chat-content">

            <div class="message assistant-message">

                <div class="message-label">
                    AOI Agent
                </div>

                <div class="message-card">

                    <p>
                        Hello. I am AOI Agent.
                    </p>

                    <p>
                        I can help with AOI inspection,
                        defect analysis, PPM, calibration
                        procedures, and technical questions.
                    </p>

                </div>

            </div>

        </div>
    `;

}


export function addUserMessage(
    question
) {

    const chatContent =
        getChatContent();

    const message =
        document.createElement(
            "div"
        );

    message.className =
        "message user-message";

    message.innerHTML = `
        <div class="message-label">
            You
        </div>

        <div class="message-card">
            <p></p>
        </div>
    `;

    message.querySelector("p")
        .textContent = question;

    chatContent.appendChild(
        message
    );

    scrollToBottom();

}


export function addThinkingMessage() {

    const chatContent =
        getChatContent();

    const message =
        document.createElement(
            "div"
        );

    message.id = "thinkingMessage";

    message.className =
        "message assistant-message thinking-message";

    message.innerHTML = `
        <div class="message-label">
            AOI Agent
        </div>

        <div class="message-card">

            <div class="typing-indicator">

                <span class="typing-dot"></span>
                <span class="typing-dot"></span>
                <span class="typing-dot"></span>

            </div>

        </div>
    `;

    chatContent.appendChild(
        message
    );

    scrollToBottom();

}


export function removeThinkingMessage() {

    const thinkingMessage =
        document.getElementById(
            "thinkingMessage"
        );

    if (thinkingMessage) {

        thinkingMessage.remove();

    }

}


// =====================================================================
// ANSWER CONTENT RENDERING
//
// The backend can return answer text that embeds two kinds of special
// blocks, marked with a literal marker line:
//
//   [Table]
//   Header A | Header B | Header C
//   Row 1A | Row 1B | Row 1C
//
//   [Image text extracted via OCR]
//   - Image 1: some recognized text
//   - Image 2: some more recognized text
//
// Everything else is ordinary prose. Previously this whole string was
// dumped into a single <p> via textContent, so tables/OCR blocks showed
// up as a raw, unreadable run of "A | B | C" text. This parses the
// answer into blocks and renders tables as real <table> elements and
// OCR blocks as a clearly labeled list, while plain text still renders
// as paragraphs. All content is inserted via textContent/createElement
// (never innerHTML) so nothing in the document content can inject markup.
// =====================================================================

const TABLE_MARKER = "[Table]";
const OCR_MARKER = "[Image text extracted via OCR]";

function isBlockMarker(line) {

    return (
        line === TABLE_MARKER ||
        line === OCR_MARKER
    );

}


function parseAnswerBlocks(text) {

    const lines = (text || "").split("\n");

    const blocks = [];
    let currentParagraph = [];

    function flushParagraph() {

        if (currentParagraph.length > 0) {

            blocks.push({
                type: "paragraph",
                lines: currentParagraph
            });

            currentParagraph = [];

        }

    }

    let index = 0;

    while (index < lines.length) {

        const line = lines[index].trim();

        if (line === TABLE_MARKER) {

            flushParagraph();

            const rows = [];
            index++;

            while (
                index < lines.length &&
                lines[index].trim() !== "" &&
                !isBlockMarker(lines[index].trim())
            ) {

                rows.push(lines[index].trim());
                index++;

            }

            if (rows.length > 0) {

                blocks.push({
                    type: "table",
                    rows: rows
                });

            }

            continue;

        }

        if (line === OCR_MARKER) {

            flushParagraph();

            const items = [];
            index++;

            while (
                index < lines.length &&
                lines[index].trim() !== "" &&
                !isBlockMarker(lines[index].trim())
            ) {

                items.push(lines[index].trim());
                index++;

            }

            if (items.length > 0) {

                blocks.push({
                    type: "ocr",
                    items: items
                });

            }

            continue;

        }

        if (line === "") {

            flushParagraph();
            index++;
            continue;

        }

        currentParagraph.push(line);
        index++;

    }

    flushParagraph();

    return blocks;

}


function buildTableElement(rows) {

    const wrapper =
        document.createElement("div");

    wrapper.className =
        "answer-table-wrapper";

    const table =
        document.createElement("table");

    table.className = "answer-table";

    const parsedRows = rows.map(
        (row) =>
            row
                .split("|")
                .map((cell) => cell.trim())
                .filter((cell) => cell !== "")
    ).filter((cells) => cells.length > 0);

    if (parsedRows.length === 0) {

        return wrapper;

    }

    const thead =
        document.createElement("thead");

    const headRow =
        document.createElement("tr");

    parsedRows[0].forEach((cellText) => {

        const th =
            document.createElement("th");

        th.textContent = cellText;

        headRow.appendChild(th);

    });

    thead.appendChild(headRow);
    table.appendChild(thead);

    if (parsedRows.length > 1) {

        const tbody =
            document.createElement("tbody");

        parsedRows.slice(1).forEach((cells) => {

            const tr =
                document.createElement("tr");

            cells.forEach((cellText) => {

                const td =
                    document.createElement("td");

                td.textContent = cellText;

                tr.appendChild(td);

            });

            tbody.appendChild(tr);

        });

        table.appendChild(tbody);

    }

    wrapper.appendChild(table);

    return wrapper;

}


function buildOcrElement(items, images) {

    const imageUrlByIndex = new Map();

    (images || []).forEach((image) => {

        if (
            image &&
            image.index != null &&
            image.url
        ) {

            imageUrlByIndex.set(
                Number(image.index),
                image.url
            );

        }

    });

    const wrapper =
        document.createElement("div");

    wrapper.className =
        "answer-ocr-block";

    const label =
        document.createElement("div");

    label.className = "answer-ocr-label";
    label.textContent = "Image (OCR)";

    wrapper.appendChild(label);

    const list =
        document.createElement("ul");

    list.className = "answer-ocr-list";

    items.forEach((item) => {

        const withoutBullet =
            item.replace(/^-\s*/, "");

        const match = withoutBullet.match(
            /^Image\s+(\d+)\s*:\s*(.*)$/i
        );

        const li =
            document.createElement("li");

        if (match) {

            const imageIndex =
                Number(match[1]);

            const imageUrl =
                imageUrlByIndex.get(
                    imageIndex
                );

            if (imageUrl) {

                const imageLink =
                    document.createElement("a");

                imageLink.href = imageUrl;
                imageLink.target = "_blank";
                imageLink.rel = "noopener";

                const image =
                    document.createElement("img");

                image.src = imageUrl;
                image.alt = `Image ${imageIndex}`;
                image.loading = "lazy";
                image.className =
                    "answer-ocr-image";

                imageLink.appendChild(image);
                li.appendChild(imageLink);

            }

            const labelSpan =
                document.createElement("span");

            labelSpan.className =
                "answer-ocr-item-label";

            labelSpan.textContent =
                `Image ${imageIndex}: `;

            li.appendChild(labelSpan);

            li.appendChild(
                document.createTextNode(
                    match[2]
                )
            );

        } else {

            li.textContent = withoutBullet;

        }

        list.appendChild(li);

    });

    wrapper.appendChild(list);

    return wrapper;

}


function renderAnswerContent(container, text, images) {

    container.innerHTML = "";

    const blocks = parseAnswerBlocks(text);

    if (blocks.length === 0) {

        const p =
            document.createElement("p");

        p.textContent =
            "No answer available.";

        container.appendChild(p);

        return;

    }

    blocks.forEach((block) => {

        if (block.type === "table") {

            container.appendChild(
                buildTableElement(block.rows)
            );

        } else if (block.type === "ocr") {

            container.appendChild(
                buildOcrElement(block.items, images)
            );

        } else {
            const p = document.createElement("p");
            
            // 1. Escape HTML for security
            let safeLines = block.lines.map(line => 
                line.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
            );
            
            // 2. Join lines with <br> to preserve the natural list line breaks
            let text = safeLines.join("<br>");
            
            // 3. Convert Markdown Bold (**text**) into actual HTML bold tags
            text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
            
            p.innerHTML = text;
            container.appendChild(p);
        }

    });

}


export function addAssistantMessage(
    result
) {

    const chatContent =
        getChatContent();

    const message =
        document.createElement(
            "div"
        );

    message.className =
        "message assistant-message";

    message.innerHTML = `
        <div class="message-label">
            AOI Agent
        </div>

        <div class="message-card">

            <div class="answer-content"></div>

            <button
                type="button"
                class="show-full-toggle"
                style="display: none;"
            >
                Show full context
            </button>

            <div
                class="answer-full-content"
                style="display: none;"
            ></div>

            <div class="answer-meta">

                <div class="confidence">
                    Confidence:
                    <strong class="confidence-value"></strong>
                </div>

            </div>

            <div class="sources"></div>

        </div>
    `;

    renderAnswerContent(
        message.querySelector(
            ".answer-content"
        ),
        result.answer || "",
        result.images || []
    );


    const fullContext =
        result.full_context;

    const answerText =
        result.answer || "";

    if (
        fullContext &&
        fullContext.trim() !== "" &&
        fullContext.trim() !== answerText.trim()
    ) {

        const toggleButton =
            message.querySelector(
                ".show-full-toggle"
            );

        const fullContentContainer =
            message.querySelector(
                ".answer-full-content"
            );

        toggleButton.style.display = "";

        let expanded = false;

        toggleButton.addEventListener(
            "click",
            () => {

                expanded = !expanded;

                if (expanded) {

                    if (
                        !fullContentContainer
                            .dataset.rendered
                    ) {

                        renderAnswerContent(
                            fullContentContainer,
                            fullContext,
                            result.full_images ||
                                result.images ||
                                []
                        );

                        fullContentContainer
                            .dataset.rendered = "true";

                    }

                    fullContentContainer.style.display = "";

                    toggleButton.textContent =
                        "Hide full context";

                } else {

                    fullContentContainer.style.display = "none";

                    toggleButton.textContent =
                        "Show full context";

                }

            }
        );

    }


    const confidence =
        Number(
            result.confidence || 0
        );

    message.querySelector(
        ".confidence-value"
    ).textContent =
        `${Math.round(confidence * 100)}%`;


    const sourcesContainer =
        message.querySelector(
            ".sources"
        );


    if (
        Array.isArray(result.sources) &&
        result.sources.length > 0
    ) {

        result.sources.forEach(
            (source) => {

                const sourceItem =
                    document.createElement(
                        "div"
                    );

                sourceItem.className =
                    "source-item";

                const documentName =
                    source.document ||
                    "Unknown document";

                const fileName =
                    source.file || "";

                sourceItem.textContent =
                    fileName
                        ? `${documentName} — ${fileName}`
                        : documentName;

                sourcesContainer.appendChild(
                    sourceItem
                );

            }
        );

    }


    chatContent.appendChild(
        message
    );

    scrollToBottom();

}
