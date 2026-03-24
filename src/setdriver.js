const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

/**
 * Persists DRIVER_CHANNEL_ID to the Railway service environment via the
 * Railway API so the value survives redeployments.
 *
 * Requires the following Railway-injected variables to be present:
 *   RAILWAY_API_TOKEN   – a Railway API token with write access (set manually)
 *   RAILWAY_SERVICE_ID  – injected automatically by Railway
 *   RAILWAY_ENVIRONMENT_ID – injected automatically by Railway
 */
async function persistToRailway(channelId) {
  const token = process.env.RAILWAY_API_TOKEN;
  const serviceId = process.env.RAILWAY_SERVICE_ID;
  const environmentId = process.env.RAILWAY_ENVIRONMENT_ID;

  if (!token || !serviceId || !environmentId) {
    console.warn('⚠️  Railway API credentials manquants — DRIVER_CHANNEL_ID non persisté sur Railway.');
    return;
  }

  const mutation = `
    mutation UpsertVariable($input: VariableUpsertInput!) {
      variableUpsert(input: $input)
    }
  `;

  const response = await fetch('https://backboard.railway.app/graphql/v2', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({
      query: mutation,
      variables: {
        input: {
          serviceId,
          environmentId,
          name: 'DRIVER_CHANNEL_ID',
          value: channelId,
        },
      },
    }),
  });

  const data = await response.json();
  if (data.errors) {
    throw new Error(data.errors.map(e => e.message).join(', '));
  }
}

const setdriverCommand = {
  data: new SlashCommandBuilder()
    .setName('setdriver')
    .setDescription('Configurer le salon dédié à Driver. (Propriétaire uniquement)')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption((o) =>
      o.setName('salon').setDescription('Salon où Driver répondra à tous les messages').setRequired(true)
    ),

  async execute(interaction) {
    // Propriétaire uniquement
    if (interaction.guild.ownerId !== interaction.user.id) {
      return interaction.reply({ content: '❌ Seul le propriétaire du serveur peut configurer Driver.', ephemeral: true });
    }

    const salon = interaction.options.getChannel('salon');

    // Mettre à jour la variable d'environnement en mémoire immédiatement
    process.env.DRIVER_CHANNEL_ID = salon.id;

    // Persister sur Railway pour survivre aux redéploiements
    try {
      await persistToRailway(salon.id);
      console.log(`✅ DRIVER_CHANNEL_ID=${salon.id} persisté sur Railway.`);
    } catch (err) {
      console.error('❌ Erreur persistance Railway:', err.message);
      // On continue quand même — la valeur est en mémoire pour cette session
    }

    await interaction.reply({
      content: `✅ Driver répondra désormais dans ${salon} ! Attention aux dégâts... 🚗💨`,
      ephemeral: true,
    });
  },
};

const driverstatusCommand = {
  data: new SlashCommandBuilder()
    .setName('driverstatus')
    .setDescription('Afficher la configuration actuelle de Driver.'),

  async execute(interaction) {
    const channelId = process.env.DRIVER_CHANNEL_ID;
    if (channelId) {
      const channel = interaction.guild.channels.cache.get(channelId);
      const channelMention = channel ? `${channel}` : `salon inconnu (ID: ${channelId})`;
      await interaction.reply({
        content: `🚗 Driver est configuré pour répondre dans **${channelMention}**.`,
        ephemeral: true,
      });
    } else {
      await interaction.reply({
        content: '⚠️ Aucun salon configuré — Driver répond dans **tous les salons** (mode fallback). Utilise `/setdriver` pour restreindre à un salon.',
        ephemeral: true,
      });
    }
  },
};

module.exports = setdriverCommand;
module.exports.driverstatus = driverstatusCommand;

