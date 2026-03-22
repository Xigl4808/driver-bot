const fs = require('fs');
const path = require('path');

const CONFIG_FILE = path.join(__dirname, '../../config.json');

function loadConfig() {
  if (!fs.existsSync(CONFIG_FILE)) return {};
  try { return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8')); } catch { return {}; }
}

function saveConfig(config) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

function getDriverChannel(guildId) {
  const config = loadConfig();
  return config[guildId]?.driverChannel || process.env.DRIVER_CHANNEL_ID || null;
}

function setDriverChannel(guildId, channelId) {
  const config = loadConfig();
  if (!config[guildId]) config[guildId] = {};
  config[guildId].driverChannel = channelId;
  saveConfig(config);
}

module.exports = { getDriverChannel, setDriverChannel };
