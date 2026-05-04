require('dotenv').config();
const { Client, GatewayIntentBits, Collection } = require('discord.js');
const { generateDriverResponse } = require('./src/driver');
const setdriver = require('./src/setdriver');

// ── Chargement de la config persistante au démarrage ─────────────────────────
const { loadConfig } = setdriver;
const cfg = loadConfig();
if (cfg.DRIVER_CHANNEL_ID) {
  process.env.DRIVER_CHANNEL_ID = cfg.DRIVER_CHANNEL_ID;
  console.log(`📂 Config chargée : DRIVER_CHANNEL_ID=${cfg.DRIVER_CHANNEL_ID}`);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

client.commands = new Collection();
client.commands.set('setdriver', setdriver);

// ── Prêt ──────────────────────────────────────────────────────────────────────
client.once('ready', () => {
  console.log(`\n🚗 Driver connecté en tant que ${client.user.tag}`);
  console.log(`😤 Salon configuré : ${process.env.DRIVER_CHANNEL_ID || 'Aucun (utilise /setdriver)'}`);
  client.user.setActivity('🏎️ Vanda Dendrobium | KD machine', { type: 0 });
});

// ── Commandes slash ───────────────────────────────────────────────────────────
client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  const command = client.commands.get(interaction.commandName);
  if (!command) return;
  try {
    await command.execute(interaction);
  } catch (err) {
    console.error(err);
    await interaction.reply({ content: '❌ Erreur.', ephemeral: true });
  }
});

// ── Messages ──────────────────────────────────────────────────────────────────
client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  if (!process.env.DRIVER_CHANNEL_ID) return;
  if (message.channel.id !== process.env.DRIVER_CHANNEL_ID) return;

  await message.channel.sendTyping();

  const member = message.member ?? null;

  try {
    const response = await generateDriverResponse(
      message.author.id,
      `${message.author.username} dit : ${message.content}`,
      member
    );
    await message.reply(response);
  } catch (err) {
    console.error('Erreur réponse Driver:', err);
    await message.reply("...même moi j'ai des crashes. Réessaie, timbré.");
  }
});

// ── Login ──────────────────────────────────────────────────────────────────────
client.login(process.env.BOT_TOKEN).catch((err) => {
  console.error('❌ Erreur de connexion:', err);
  process.exit(1);
});
