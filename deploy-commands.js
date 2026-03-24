require('dotenv').config();
const { REST, Routes } = require('discord.js');
const setdriver = require('./src/setdriver');
const { driverstatus } = require('./src/setdriver');

const commands = [setdriver.data.toJSON(), driverstatus.data.toJSON()];

const rest = new REST({ version: '10' }).setToken(process.env.BOT_TOKEN);

(async () => {
  try {
    console.log('📤 Déploiement des commandes de Driver...');
    await rest.put(
      Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
      { body: commands }
    );
    console.log('✅ Commandes déployées !');
  } catch (err) {
    console.error('❌ Erreur:', err);
  }
})();
