const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = process.env.PORT || 3002;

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

    // Handle root path - redirect to bfcache demo
    if (pathname === '/') {
        pathname = '/index2.html';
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
                            color: #1565c0; 
                            text-decoration: none; 
                            border-bottom: 1px solid #1565c0;
                        }
                    </style>
                </head>
                <body>
                    <h1>404 - 页面未找到</h1>
                    <p>请求的页面不存在</p>
                    <a href="/index2.html">返回 bfcache 演示首页</a>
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

            // Set headers optimized for bfcache
            res.writeHead(200, { 
                'Content-Type': contentType,
                // 允许浏览器缓存，但仍然验证
                'Cache-Control': 'public, max-age=300, must-revalidate',
                'Last-Modified': new Date().toUTCString(),
                'ETag': `"${Date.now()}-${Math.random()}"`,
                // 不设置 X-Accel-Expires，让 bfcache 正常工作
            });
            res.end(data);
        });
    });
});

server.listen(PORT, () => {
    console.log(`🚀 bfcache Server running at http://localhost:${PORT}/`);
    console.log('🔄 浏览器原生缓存演示页面:');
    console.log('');
    console.log(`  http://localhost:${PORT}/index2.html  - Feeds list (bfcache)`);
    console.log(`  http://localhost:${PORT}/detail2.html - Article details (bfcache)`);
    console.log('');
    console.log('📋 特性:');
    console.log('  • 浏览器原生 bfcache 页面缓存');
    console.log('  • 毫秒级页面恢复速度');
    console.log('  • 自动保持滚动位置和所有状态');
    console.log('  • 零配置，完全依赖浏览器优化');
    console.log('  • 智能内存管理');
    console.log('');
    console.log('💡 说明:');
    console.log('  • 使用 bfcache 友好的缓存头');
    console.log('  • 移除了所有阻止 bfcache 的代码');
    console.log('  • 浏览器自动处理页面恢复');
    console.log('  • 适合内容浏览型应用');
    console.log('');
    console.log('🎯 测试方法:');
    console.log('  1. 打开首页，滚动查看内容');
    console.log('  2. 点击文章进入详情页');
    console.log('  3. 使用浏览器返回按钮');
    console.log('  4. 观察页面瞬间恢复，滚动位置完美保持');
    console.log('');
    console.log('🔄 要启动其他演示服务器:');
    console.log('  npm start               (Service Worker - 端口 8080)');
    console.log('  npm run start:fallback  (sessionStorage - 端口 3001)');
    console.log('  npm run start:all       (同时启动所有三个服务器)');
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n👋 Shutting down bfcache server...');
    server.close(() => {
        console.log('✅ bfcache Server closed');
        process.exit(0);
    });
});
