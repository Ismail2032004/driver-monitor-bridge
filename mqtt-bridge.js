// MQTT Bridge Server for ESP32 Driver Monitor
// Receives HTTP POST from ESP32 → Publishes to HiveMQ MQTT

const express = require('express');
const mqtt = require('mqtt');

const app = express();
app.use(express.json());

// Environment variables (set these in Railway)
const MQTT_BROKER = process.env.MQTT_BROKER || '76d22c0db9e74897ad9c57f9a83230c6.s1.eu.hivemq.cloud';
const MQTT_PORT = process.env.MQTT_PORT || 8883;
const MQTT_USER = process.env.MQTT_USER || 'IsmailAdam2032004';
const MQTT_PASSWORD = process.env.MQTT_PASSWORD || 'JayKay44';
const PORT = process.env.PORT || 3000;

// Connect to MQTT broker
const mqttClient = mqtt.connect(`mqtts://${MQTT_BROKER}:${MQTT_PORT}`, {
  username: MQTT_USER,
  password: MQTT_PASSWORD,
  rejectUnauthorized: false
});

mqttClient.on('connect', () => {
  console.log('✓ Connected to HiveMQ MQTT broker');
});

mqttClient.on('error', (err) => {
  console.error('MQTT Error:', err);
});

// Health check endpoint
app.get('/', (req, res) => {
  res.json({ 
    status: 'running', 
    mqtt_connected: mqttClient.connected,
    uptime: process.uptime()
  });
});

// Receive telemetry from ESP32
app.post('/telemetry', (req, res) => {
  const data = req.body;
  
  if (!data.driver_id) {
    return res.status(400).json({ error: 'Missing driver_id' });
  }
  
  const topic = `drivers/${data.driver_id}/telemetry`;
  const payload = JSON.stringify(data);
  
  mqttClient.publish(topic, payload, { qos: 0 }, (err) => {
    if (err) {
      console.error('Publish error:', err);
      return res.status(500).json({ error: 'Failed to publish' });
    }
    
    console.log(`✓ Published to ${topic}`);
    res.json({ success: true, topic });
  });
});

// Receive trip events from ESP32
app.post('/trip', (req, res) => {
  const data = req.body;
  
  if (!data.driver_id) {
    return res.status(400).json({ error: 'Missing driver_id' });
  }
  
  const topic = `drivers/${data.driver_id}/trip`;
  const payload = JSON.stringify(data);
  
  mqttClient.publish(topic, payload, { qos: 0 }, (err) => {
    if (err) {
      console.error('Publish error:', err);
      return res.status(500).json({ error: 'Failed to publish' });
    }
    
    console.log(`✓ Trip event: ${data.event}`);
    res.json({ success: true, topic });
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Bridge server running on port ${PORT}`);
});
