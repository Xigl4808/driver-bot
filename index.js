require('dotenv').config();
const { Client, GatewayIntentBits, Collection } = require('discord.js');
const { generateDriverResponse } = require('./src/driver');
const setdriver = require('./src/setdriver');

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
  // Ignorer les bots et les messages hors du salon configuré
  if (message.author.bot) return;
  if (!process.env.DRIVER_CHANNEL_ID) return;
  if (message.channel.id !== process.env.DRIVER_CHANNEL_ID) return;

  // Indicateur de frappe pendant que l'IA génère la réponse
  await message.channel.sendTyping();

  try {
    const response = await generateDriverResponse(
      message.author.id,
      `${message.author.username} dit : ${message.content}`
    );
    await message.reply(response);
  } catch (err) {
    console.error('Erreur réponse Driver:', err);
    await message.reply("...même moi j'ai des crashes. Réessaie, timbré.");
  }
});

// ── Arrêt automatique à 0h UTC+1 (23h UTC) ───────────────────────────────────
function scheduleShutdown() {
  const now = new Date();
  const next = new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
    23, 0, 0, 0
  ));

  // Si 23h UTC est déjà passé aujourd'hui, viser demain
  if (next <= now) {
    next.setUTCDate(next.getUTCDate() + 1);
  }

  const msUntilShutdown = next - now;
  console.log(`⏰ Arrêt automatique planifié dans ${Math.round(msUntilShutdown / 60000)} minutes (0h UTC+1).`);

  setTimeout(async () => {
    console.log('🌙 0h UTC+1 — Arrêt automatique du bot.');
    try {
      await client.user.setStatus('invisible');
      await client.destroy();
    } catch (err) {
      console.error('Erreur lors de l\'arrêt:', err);
    } finally {
      process.exit(0);
    }
  }, msUntilShutdown);
}

// ── Login ──────────────────────────────────────────────────────────────────────
client.login(process.env.BOT_TOKEN).catch((err) => {
  console.error('❌ Erreur de connexion:', err);
  process.exit(1);
});

client.once('ready', () => {
  scheduleShutdown();
});
