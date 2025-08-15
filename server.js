const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = process.env.PORT || 8080;

const mimeTypes = {
    '.html': 'text/html',
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
    const parsedUrl = url.parse(req.url, true);
    let pathname = parsedUrl.pathname;

    // Handle root path
    if (pathname === '/') {
        pathname = '/index.html';
    }

    const filePath = path.join(__dirname, pathname);
    const ext = path.extname(filePath);
    const contentType = mimeTypes[ext] || 'text/plain';

    // Security check - prevent directory traversal
    if (!filePath.startsWith(__dirname)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
    }

    // Check if file exists
    fs.access(filePath, fs.constants.F_OK, (err) => {
        if (err) {
            // File not found
            res.writeHead(404, { 'Content-Type': 'text/html' });
            res.end(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>404 - 页面未找到</title>
                    <style>
                        body { 
                            font-family: -apple-system, BlinkMacSystemFont, sans-serif; 
                            text-align: center; 
                            padding: 2rem; 
                            color: #666;
                        }
                        h1 { color: #000; margin-bottom: 1rem; }
                        a { 
                            color: #000; 
                            text-decoration: none; 
                            border-bottom: 1px solid #000;
                        }
                    </style>
                </head>
                <body>
                    <h1>404 - 页面未找到</h1>
                    <p>请求的页面不存在</p>
                    <a href="/">返回首页</a>
                </body>
                </html>
            `);
            return;
        }

        // Read and serve the file
        fs.readFile(filePath, (err, data) => {
            if (err) {
                res.writeHead(500);
                res.end('Internal Server Error');
                return;
            }

            // Set appropriate headers for Service Worker compatibility
            res.writeHead(200, { 
                'Content-Type': contentType,
                'Cache-Control': 'no-cache, must-revalidate, proxy-revalidate, max-age=0',
                'Pragma': 'no-cache',
                'Expires': '0',
                'Last-Modified': new Date().toUTCString(),
                'ETag': `"${Date.now()}-${Math.random()}"`,
                // 禁用 bfcache
                'X-Accel-Expires': '0'
            });
            res.end(data);
        });
    });
});

server.listen(PORT, () => {
    console.log(`🚀 Main Server (Service Worker) running at http://localhost:${PORT}/`);
    console.log('📱 Service Worker 演示页面:');
    console.log('');
    console.log(`  http://localhost:${PORT}/         - Feeds list (Service Worker)`);
    console.log(`  http://localhost:${PORT}/detail.html - Article details (Service Worker)`);
    console.log('');
    console.log('📋 特性:');
    console.log('  • Service Worker 动态页面缓存');
    console.log('  • 智能缓存恢复检测');
    console.log('  • 浏览器原生滚动位置恢复');
    console.log('  • 无限滚动 feeds 列表');
    console.log('');
    console.log('💡 说明:');
    console.log('  • 使用兼容 Service Worker 的缓存头（无 no-store）');
    console.log('  • 从详情页返回时从动态缓存快速恢复');
    console.log('  • 修复了重复 loadFeeds 的问题');
    console.log('  • 支持离线访问');
    console.log('');
    console.log('🔄 要启动降级方案服务器，请运行:');
    console.log('  npm run start:fallback  (端口 3001)');
    console.log('  npm run start:both      (同时启动两个服务器)');
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n👋 Shutting down server...');
    server.close(() => {
        console.log('✅ Server closed');
        process.exit(0);
    });
});
