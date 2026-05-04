const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const fs = require('fs');
const path = require('path');

const configPath = path.join(__dirname, '../../config.json');

function loadConfig() {
  try {
    return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
  } catch {
    return {};
  }
}

function saveConfig(data) {
  try {
    fs.writeFileSync(configPath, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('❌ Erreur sauvegarde config.json :', err);
  }
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setdriver')
    .setDescription('Configurer le salon dédié à Driver. (Propriétaire uniquement)')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption((o) =>
      o.setName('salon')
        .setDescription('Salon où Driver répondra à tous les messages')
        .setRequired(true)
    ),

  async execute(interaction) {
    if (interaction.guild.ownerId !== interaction.user.id) {
      return interaction.reply({
        content: '❌ Seul le propriétaire du serveur peut configurer Driver.',
        ephemeral: true,
      });
    }

    const salon = interaction.options.getChannel('salon');

    // Sauvegarde en mémoire
    process.env.DRIVER_CHANNEL_ID = salon.id;

    // Sauvegarde persistante dans config.json
    const config = loadConfig();
    config.DRIVER_CHANNEL_ID = salon.id;
    saveConfig(config);

    await interaction.reply({
      content: `✅ Driver répondra désormais dans ${salon} ! Attention aux dégâts... 🚗💨`,
      ephemeral: true,
    });
  },

  loadConfig,
};
