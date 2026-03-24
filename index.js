require('dotenv').config();
const { Client, GatewayIntentBits, Collection } = require('discord.js');
const { generateDriverResponse, testGroqConnection } = require('./src/driver');
const setdriver = require('./src/setdriver');
const { driverstatus } = require('./src/setdriver');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

client.commands = new Collection();
client.commands.set('setdriver', setdriver);
client.commands.set('driverstatus', driverstatus);

// ── Prêt ──────────────────────────────────────────────────────────────────────
client.once('ready', async () => {
  console.log(`\n🚗 Driver connecté en tant que ${client.user.tag}`);
  if (process.env.DRIVER_CHANNEL_ID) {
    console.log(`😤 Salon configuré : <#${process.env.DRIVER_CHANNEL_ID}> (ID: ${process.env.DRIVER_CHANNEL_ID})`);
  } else {
    console.log('⚠️  DRIVER_CHANNEL_ID non défini — Driver répondra dans TOUS les salons (mode fallback). Utilise /setdriver pour restreindre à un salon.');
  }
  client.user.setActivity('🏎️ Vanda Dendrobium | KD machine', { type: 0 });

  // Verify Groq API connectivity at startup so misconfigurations are caught early
  console.log('🔌 Test de connexion Groq en cours...');
  const groqTest = await testGroqConnection();
  if (groqTest.ok) {
    console.log('✅ Groq API opérationnelle — le bot est prêt à répondre.');
  } else {
    console.error(`❌ Groq API inaccessible : ${groqTest.error}`);
    console.error('⚠️  Le bot démarrera quand même, mais les réponses IA seront indisponibles jusqu\'à ce que le problème soit résolu.');
  }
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

  // Ignorer les bots
  if (message.author.bot) return;

  // Si un salon est configuré, ignorer les messages hors de ce salon.
  // Si aucun salon n'est configuré, répondre dans tous les salons (mode fallback).
  if (process.env.DRIVER_CHANNEL_ID && message.channel.id !== process.env.DRIVER_CHANNEL_ID) return;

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
    console.log('🌙 0h UTC+1 — Déconnexion du bot (actif à nouveau à 8h UTC+1).');
    isSleeping = true;
    try {
      // Passer en invisible avant de couper la connexion pour que Discord
      // affiche le bot comme hors-ligne immédiatement
      await client.user.setPresence({ status: 'invisible', activities: [] });
    } catch (err) {
      console.error('Erreur lors du changement de présence:', err);
    }
    // Détruire la connexion WebSocket : le bot apparaît hors-ligne sur Discord.
    // Le cron de déploiement le redémarrera à 7h UTC (8h UTC+1).
    client.destroy();
    console.log('🔌 Connexion WebSocket fermée — bot hors-ligne jusqu\'au prochain déploiement.');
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
