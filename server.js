const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

const DATA_FILE = path.join(__dirname, 'data', 'stations.json');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

function readData() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return [];
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    if (!raw.trim()) {
      return [];
    }
    return JSON.parse(raw);
  } catch (error) {
    console.error('Помилка читання даних:', error);
    return [];
  }
}

function writeData(data) {
  try {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    console.error('Помилка запису даних:', error);
    return false;
  }
}

app.get('/api/stations', (req, res) => {
  const stations = readData();
  res.json(stations);
});

app.post('/api/stations', (req, res) => {
  try {
    const station = {
      id: Date.now().toString(),
      location: String(req.body.location || '').trim(),
      address: String(req.body.address || '').trim(),
      type: String(req.body.type || '').trim(),
      power: Number(req.body.power || 0),
      lat: Number(req.body.lat || 0),
      lng: Number(req.body.lng || 0),
      createdAt: new Date().toISOString()
    };

    if (!station.location || !station.address || !station.type || !station.power) {
      return res.status(400).json({
        success: false,
        message: 'Будь ласка, заповніть усі обов\'язкові поля.'
      });
    }

    const stations = readData();
    stations.push(station);

    if (writeData(stations)) {
      return res.status(201).json({
        success: true,
        message: 'Станцію успішно додано',
        data: station
      });
    }

    throw new Error('Помилка запису даних');
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Помилка збереження станції',
      error: error.message
    });
  }
});

app.delete('/api/stations/:id', (req, res) => {
  try {
    const stations = readData();
    const filtered = stations.filter((item) => item.id !== req.params.id);

    if (writeData(filtered)) {
      return res.json({
        success: true,
        message: 'Станцію видалено'
      });
    }

    throw new Error('Помилка запису даних');
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Помилка видалення станції',
      error: error.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`Сервер запущено на http://localhost:${PORT}`);
});
