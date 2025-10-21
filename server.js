const express = require('express');
const cors = require('cors');

const app = express();

// 详细的CORS配置 - 必须放在最前面
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Origin', 'X-Requested-With']
}));

// 处理预检请求
app.options('*', (req, res) => {
    console.log('🔄 处理预检请求:', req.method, req.url);
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept, Origin, X-Requested-With');
    res.sendStatus(200);
});

app.use(express.json());

// 存储数据的简单内存数据库
let vocabularyData = [];

// 健康检查接口
app.get('/', (req, res) => {
    console.log('✅ 健康检查请求收到');
    res.json({ 
        message: '词汇同步服务器运行正常！',
        timestamp: new Date().toISOString(),
        server: 'Render',
        status: 'active',
        userCount: vocabularyData.length,
        totalWords: vocabularyData.reduce((sum, user) => sum + user.words.length, 0),
        endpoints: [
            'GET  /',
            'POST /api/sync',
            'GET  /api/data/:userId',
            'GET  /api/partner/:partnerId', 
            'GET  /api/users',
            'GET  /health'
        ]
    });
});

// 同步数据接口 - 修复POST请求处理
app.post('/api/sync', (req, res) => {
    console.log('📨 收到同步请求');
    console.log('请求头:', req.headers);
    console.log('请求体:', JSON.stringify(req.body, null, 2));
    
    try {
        const { userId, userName, words } = req.body;
        
        if (!userId) {
            console.log('❌ 缺少userId');
            return res.status(400).json({
                success: false,
                message: '缺少必要参数: userId'
            });
        }
        
        console.log('📊 处理数据:', {
            userId,
            userName: userName || '未知用户', 
            wordCount: words ? words.length : 0
        });
        
        // 简单的数据存储
        const userIndex = vocabularyData.findIndex(item => item.userId === userId);
        
        if (userIndex >= 0) {
            // 更新现有用户数据
            vocabularyData[userIndex] = {
                userId,
                userName: userName || '未知用户',
                words: words || [],
                lastSync: new Date().toISOString()
            };
            console.log('🔄 更新用户数据');
        } else {
            // 添加新用户数据
            vocabularyData.push({
                userId,
                userName: userName || '未知用户',
                words: words || [],
                lastSync: new Date().toISOString()
            });
            console.log('➕ 添加新用户');
        }
        
        const response = { 
            success: true, 
            message: '同步成功！',
            count: words ? words.length : 0,
            totalUsers: vocabularyData.length
        };
        
        console.log('✅ 返回响应:', response);
        res.json(response);
        
    } catch (error) {
        console.error('❌ 同步错误:', error);
        res.status(500).json({ 
            success: false, 
            message: '同步失败: ' + error.message 
        });
    }
});

// 获取用户数据接口
app.get('/api/data/:userId', (req, res) => {
    console.log('📥 获取用户数据:', req.params.userId);
    
    try {
        const { userId } = req.params;
        
        const userData = vocabularyData.find(item => item.userId === userId);
        
        if (userData) {
            res.json({
                success: true,
                words: userData.words,
                userName: userData.userName,
                lastSync: userData.lastSync,
                wordCount: userData.words.length
            });
        } else {
            res.json({
                success: true,
                words: [],
                message: '未找到用户数据'
            });
        }
        
    } catch (error) {
        console.error('获取数据错误:', error);
        res.status(500).json({ 
            success: false, 
            message: '获取数据失败' 
        });
    }
});

// 获取伙伴数据接口
app.get('/api/partner/:partnerId', (req, res) => {
    console.log('👥 获取伙伴数据:', req.params.partnerId);
    
    try {
        const { partnerId } = req.params;
        
        const partnerData = vocabularyData.find(item => item.userId === partnerId);
        
        if (partnerData) {
            res.json({
                success: true,
                words: partnerData.words,
                partnerName: partnerData.userName,
                lastSync: partnerData.lastSync,
                wordCount: partnerData.words.length
            });
        } else {
            res.json({
                success: true,
                words: [],
                partnerName: '未知用户',
                message: '未找到伙伴数据'
            });
        }
        
    } catch (error) {
        console.error('获取伙伴数据错误:', error);
        res.status(500).json({ 
            success: false, 
            message: '获取伙伴数据失败' 
        });
    }
});

// 获取所有用户列表（用于调试）
app.get('/api/users', (req, res) => {
    console.log('📋 获取用户列表');
    res.json({
        success: true,
        users: vocabularyData.map(item => ({
            userId: item.userId,
            userName: item.userName,
            wordCount: item.words.length,
            lastSync: item.lastSync
        }))
    });
});

// 服务器状态检查
app.get('/health', (req, res) => {
    res.json({ 
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        memory: process.memoryUsage()
    });
});

// 404处理
app.use('*', (req, res) => {
    console.log('❓ 未知请求:', req.method, req.originalUrl);
    res.status(404).json({
        success: false,
        message: `接口不存在: ${req.method} ${req.originalUrl}`,
        availableEndpoints: [
            'GET  /',
            'POST /api/sync',
            'GET  /api/data/:userId',
            'GET  /api/partner/:partnerId',
            'GET  /api/users',
            'GET  /health'
        ]
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
    console.log('🎉 词汇同步服务器在 Render 启动成功！');
    console.log(`📍 端口: ${PORT}`);
    console.log('🌐 服务器地址: https://vocabulary-sync-server.onrender.com');
    console.log('📝 可用接口:');
    console.log('   GET  /');
    console.log('   POST /api/sync');
    console.log('   GET  /api/data/:userId');
    console.log('   GET  /api/partner/:partnerId');
    console.log('   GET  /api/users');
    console.log('   GET  /health');
});