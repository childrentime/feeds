const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = process.env.PORT || 3001; // 不同的端口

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

    // Handle root path - 重定向到降级方案首页
    if (pathname === '/') {
        pathname = '/index1.html';
    }
    
    // 降级方案只提供 index1.html 和 detail1.html
    if (pathname === '/index.html') {
        pathname = '/index1.html';
    }
    if (pathname === '/detail.html') {
        pathname = '/detail1.html';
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
                    <a href="/">返回首页（降级方案）</a>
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

            // Set appropriate headers with strict cache control
            res.writeHead(200, { 
                'Content-Type': contentType,
                'Cache-Control': 'no-cache, no-store, must-revalidate, max-age=0',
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
    console.log(`🔄 Fallback Server (sessionStorage) running at http://localhost:${PORT}/`);
    console.log('📱 降级方案演示页面:');
    console.log('');
    console.log(`  http://localhost:${PORT}/         - Feeds list (降级版本)`);
    console.log(`  http://localhost:${PORT}/index1.html  - Feeds list (直接访问)`);
    console.log(`  http://localhost:${PORT}/detail1.html - Article details (降级版本)`);
    console.log('');
    console.log('📋 特性:');
    console.log('  • 基于 sessionStorage 的页面缓存');
    console.log('  • 无 Service Worker 依赖');
    console.log('  • 一次性缓存消费机制');
    console.log('  • 跳转前主动缓存策略');
    console.log('');
    console.log('💡 说明:');
    console.log('  • 此服务器运行在独立端口，避免 Service Worker 干扰');
    console.log('  • 专门用于演示 sessionStorage 降级方案');
    console.log('  • 不注册或使用任何 Service Worker');
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n👋 Shutting down fallback server...');
    server.close(() => {
        console.log('✅ Fallback server closed');
        process.exit(0);
    });
});
