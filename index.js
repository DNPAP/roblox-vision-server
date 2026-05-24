const express = require('express');
const { createCanvas } = require('canvas');

const app = express();
app.use(express.json({ limit: '10mb' })); 

app.post('/api/vision', async (req, res) => {
    try {
        const { canvasSize, strokes, prompt } = req.body;

        // 1. Create the invisible canvas
        const canvas = createCanvas(canvasSize.X, canvasSize.Y);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, canvasSize.X, canvasSize.Y);

        ctx.strokeStyle = 'black';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // 2. Draw the strokes
        strokes.forEach(stroke => {
            if (stroke.length < 2) return;
            ctx.beginPath();
            ctx.moveTo(stroke[0].X, stroke[0].Y);
            for (let i = 1; i < stroke.length; i++) {
                ctx.lineTo(stroke[i].X, stroke[i].Y);
            }
            ctx.stroke();
        });

        // 3. Convert to Base64 Image
        const base64Image = canvas.toDataURL('image/png');

        // 4. Send directly to 1minAI (Using the cheap Nano model!)
        const aiResponse = await fetch("https://api.1min.ai/api/chat-with-ai", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "API-KEY": process.env.API_KEY 
            },
            body: JSON.stringify({
                type: "UNIFY_CHAT_WITH_AI",
                model: "gpt-5-nano", 
                promptObject: {
                    prompt: prompt || "Analyze this drawing.",
                    history: [
                        {
                            role: "user",
                            content: [
                                { type: "text", text: prompt || "What is this a drawing of? Answer briefly." },
                                { type: "image_url", image_url: { url: base64Image } }
                            ]
                        }
                    ],
                    webSearch: false
                }
            })
        });

        const aiData = await aiResponse.json();

        // 5. Extract the answer
        if (aiData.aiRecord && aiData.aiRecord.aiRecordDetail) {
            const answer = aiData.aiRecord.aiRecordDetail.resultObject[1];
            res.json({ success: true, response: answer });
        } else {
            throw new Error(JSON.stringify(aiData));
        }

    } catch (error) {
        console.error("Server Error:", error.message);
        res.status(500).json({ success: false, error: error.message });
    }
});

const listener = app.listen(process.env.PORT || 3000, () => {
    console.log("Your 1minAI drawing server is listening on port " + listener.address().port);
});