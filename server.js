const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// 存储数据的简单内存数据库（Render重启会清空，但足够测试）
let vocabularyData = [];

// 健康检查接口 - Render需要这个
app.get('/', (req, res) => {
  res.json({ 
    message: '词汇同步服务器运行正常！',
    timestamp: new Date().toISOString(),
    server: 'Render',
    status: 'active',
    userCount: vocabularyData.length,
    totalWords: vocabularyData.reduce((sum, user) => sum + user.words.length, 0)
  });
});

// 同步数据接口
app.post('/api/sync', (req, res) => {
  try {
    const { userId, userName, words } = req.body;
    
    console.log('收到同步请求:', {
      userId,
      userName, 
      wordCount: words.length
    });
    
    if (!userId || !userName) {
      return res.status(400).json({
        success: false,
        message: '缺少必要参数: userId 或 userName'
      });
    }
    
    // 简单的数据存储
    const userIndex = vocabularyData.findIndex(item => item.userId === userId);
    
    if (userIndex >= 0) {
      // 更新现有用户数据 - 合并单词，去重
      const existingUser = vocabularyData[userIndex];
      const existingWordsMap = new Map(existingUser.words.map(word => [`${word.word}-${word.meaning}`, word]));
      
      // 添加新单词（去重）
      words.forEach(newWord => {
        const key = `${newWord.word}-${newWord.meaning}`;
        if (!existingWordsMap.has(key)) {
          existingUser.words.push(newWord);
        }
      });
      
      existingUser.lastSync = new Date().toISOString();
    } else {
      // 添加新用户数据
      vocabularyData.push({
        userId,
        userName,
        words: words,
        lastSync: new Date().toISOString()
      });
    }
    
    res.json({ 
      success: true, 
      message: '同步成功',
      count: words.length,
      totalUsers: vocabularyData.length
    });
    
  } catch (error) {
    console.error('同步错误:', error);
    res.status(500).json({ 
      success: false, 
      message: '同步失败: ' + error.message 
    });
  }
});

// 获取用户数据接口
app.get('/api/data/:userId', (req, res) => {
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

// 服务器状态检查（Render健康检查用）
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log('🎉 词汇同步服务器在 Render 启动成功！');
  console.log(`📍 端口: ${PORT}`);
});