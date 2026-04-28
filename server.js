const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

const animals = {
  red: [
    { name: '老虎', icon: '🐅' },
    { name: '狮子', icon: '🦁' },
    { name: '鳄鱼', icon: '🐊' }
  ],
  gold: [
    { name: '狼', icon: '🐺' },
    { name: '狗', icon: '🐕' },
    { name: '狐狸', icon: '🦊' }
  ],
  green: [
    { name: '兔子', icon: '🐇' },
    { name: '鹿', icon: '🦌' },
    { name: '羊', icon: '🐑' }
  ]
};

let captureStorage = [];

const captureProbabilities = {
  red: { red: 50, gold: 20, green: 5 },
  gold: { red: 80, gold: 50, green: 20 },
  green: { red: 100, gold: 80, green: 50 }
};

function attemptCapture(trapperType, animalType) {
  const probability = captureProbabilities[trapperType][animalType];
  const random = Math.random() * 100;
  return random < probability;
}

function getRandomAnimal(animalType) {
  const animalList = animals[animalType];
  const randomIndex = Math.floor(Math.random() * animalList.length);
  return { ...animalList[randomIndex], type: animalType };
}

app.post('/api/capture', (req, res) => {
  const { trapperType, animalType } = req.body;
  
  if (!trapperType || !animalType) {
    return res.status(400).json({ success: false, message: '缺少必要参数' });
  }
  
  const success = attemptCapture(trapperType, animalType);
  
  if (success) {
    const capturedAnimal = getRandomAnimal(animalType);
    captureStorage.push({
      ...capturedAnimal,
      trapperType,
      capturedAt: new Date().toISOString()
    });
    res.json({ 
      success: true, 
      animal: capturedAnimal,
      message: `捕捉成功！获得了 ${capturedAnimal.name}！`
    });
  } else {
    res.json({ 
      success: false, 
      message: '捕捉失败了，小动物跑掉了...'
    });
  }
});

app.get('/api/storage', (req, res) => {
  res.json({ storage: captureStorage, count: captureStorage.length });
});

app.delete('/api/storage', (req, res) => {
  captureStorage = [];
  res.json({ success: true, message: '仓库已清空' });
});

app.get('/api/animals', (req, res) => {
  res.json(animals);
});

app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});
