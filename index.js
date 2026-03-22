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

// ── État de veille ────────────────────────────────────────────────────────────
let isSleeping = false;

// ── Messages ──────────────────────────────────────────────────────────────────
client.on('messageCreate', async (message) => {
  // Ignorer les messages pendant la veille
  if (isSleeping) return;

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

// ── Mise en veille à 0h UTC+1 (23h UTC) ──────────────────────────────────────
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

  const msUntilSleep = next - now;
  console.log(`⏰ Mise en veille planifiée dans ${Math.round(msUntilSleep / 60000)} minutes (0h UTC+1).`);

  setTimeout(async () => {
    console.log('🌙 0h UTC+1 — Mise en veille du bot (actif à nouveau à 8h UTC+1).');
    isSleeping = true;
    try {
      await client.user.setStatus('invisible');
    } catch (err) {
      console.error('Erreur lors de la mise en veille:', err);
    }
    // Le bot reste connecté mais ignore les messages jusqu'au prochain déploiement à 7h UTC (8h UTC+1)
  }, msUntilSleep);
}

// ── Login ──────────────────────────────────────────────────────────────────────
client.login(process.env.BOT_TOKEN).catch((err) => {
  console.error('❌ Erreur de connexion:', err);
  process.exit(1);
});

client.once('ready', () => {
  scheduleShutdown();
});
