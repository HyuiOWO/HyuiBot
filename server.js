const http = require('http');

const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Hyui Casino</title>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <style>
                body {
                    font-family: Arial, sans-serif;
                    background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
                    color: #ffd700;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    height: 100vh;
                    margin: 0;
                }
                .container {
                    text-align: center;
                    padding: 40px;
                    background: rgba(0,0,0,0.3);
                    border-radius: 20px;
                    border: 2px solid #ffd700;
                }
                h1 { font-size: 3em; margin-bottom: 10px; }
                p { font-size: 1.2em; opacity: 0.9; }
                .status { color: #00ff00; font-weight: bold; }
                .emoji { font-size: 4em; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="emoji">🎰</div>
                <h1>Hyui Casino</h1>
                <p>Bot Discord Casino - <span class="status">Online</span></p>
                <p>Prefix: hyui | h! | hc! | casino | hy</p>
                <p>🚀 Bot đang hoạt động!</p>
            </div>
        </body>
        </html>
    `);
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
    console.log(`🌐 Web server đang chạy trên cổng ${PORT}`);
});

module.exports = server;
