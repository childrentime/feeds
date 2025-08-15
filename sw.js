const DYNAMIC_CACHE_NAME = 'feeds-dynamic-v1';

// Install event - 简化安装
self.addEventListener('install', (event) => {
    console.log('Service Worker installing...');
    // 立即激活新版本
    self.skipWaiting();
});

// Activate event - 清理旧缓存
self.addEventListener('activate', (event) => {
    console.log('Service Worker activating...');
    
    event.waitUntil(
        caches.keys()
            .then((cacheNames) => {
                return Promise.all(
                    cacheNames.map((cacheName) => {
                        if (cacheName !== DYNAMIC_CACHE_NAME) {
                            console.log('Deleting old cache:', cacheName);
                            return caches.delete(cacheName);
                        }
                    })
                );
            })
            .then(() => {
                // 立即接管所有页面
                return self.clients.claim();
            })
    );
});

// Fetch event - 只处理页面导航请求
self.addEventListener('fetch', (event) => {
    const request = event.request;
    const url = new URL(request.url);

    // 只处理 GET 请求
    if (request.method !== 'GET') {
        return;
    }

    // 只处理页面导航请求（HTML 页面）
    if (request.mode === 'navigate') {
        event.respondWith(handleNavigationRequest(request));
    }
    // 其他请求直接通过网络
});

// 处理页面导航请求
async function handleNavigationRequest(request) {
    const url = new URL(request.url);
    
    try {
        // 只处理主页请求
        if (url.pathname === '/' || url.pathname === '/index.html') {
            // 检查是否有动态缓存（包含用户数据的页面）
            const dynamicCachedResponse = await caches.match('/index.html?dynamic=true');
            
            if (dynamicCachedResponse) {
                console.log('✅ Service Worker: 从动态缓存恢复 feeds 页面');
                
                // 删除动态缓存，确保只使用一次
                const dynamicCache = await caches.open(DYNAMIC_CACHE_NAME);
                await dynamicCache.delete('/index.html?dynamic=true');
                
                return dynamicCachedResponse;
            }
        }

        // 没有动态缓存，直接从网络获取
        return await fetch(request);
        
    } catch (error) {
        console.error('Navigation request failed:', error);
        
        // 网络失败时的简单离线页面
        return new Response(
            `<!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>离线状态</title>
                <style>
                    body { 
                        font-family: -apple-system, BlinkMacSystemFont, sans-serif; 
                        text-align: center; 
                        padding: 2rem; 
                        color: #666;
                    }
                    h1 { color: #000; margin-bottom: 1rem; }
                    button { 
                        background: #000; 
                        color: white; 
                        border: none; 
                        padding: 1rem 2rem; 
                        border-radius: 8px; 
                        cursor: pointer;
                        margin-top: 1rem;
                    }
                </style>
            </head>
            <body>
                <h1>📵 网络连接失败</h1>
                <p>当前处于离线状态，无法加载页面</p>
                <button onclick="window.location.reload()">重试</button>
            </body>
            </html>`,
            {
                status: 503,
                statusText: 'Service Unavailable',
                headers: { 'Content-Type': 'text/html' }
            }
        );
    }
}

// 监听来自页面的消息
self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'CACHE_PAGE_STATE') {
        console.log('✅ Service Worker: 收到页面状态缓存请求');
        cachePageState(event.data.data);
    }
});

// 缓存页面状态（包含动态内容的完整HTML）
async function cachePageState(pageData) {
    try {
        const cache = await caches.open(DYNAMIC_CACHE_NAME);
        
        // 创建包含动态内容的Response对象
        const response = new Response(pageData.html, {
            headers: {
                'Content-Type': 'text/html',
                'Cache-Control': 'no-cache, must-revalidate, proxy-revalidate, max-age=0',
                'X-Cache-Source': 'dynamic-content',
                'X-Timestamp': pageData.timestamp.toString()
            }
        });
        
        // 缓存动态页面
        await cache.put('/index.html?dynamic=true', response);
        console.log('✅ Service Worker: 动态页面状态已缓存');
        
    } catch (error) {
        console.error('Service Worker: 缓存页面状态失败:', error);
    }
}