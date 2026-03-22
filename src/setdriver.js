const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '../../.env');

module.exports = {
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

    // Mettre à jour la variable d'environnement en mémoire
    process.env.DRIVER_CHANNEL_ID = salon.id;

    // Mettre à jour le fichier .env
    try {
      let envContent = fs.readFileSync(envPath, 'utf-8');
      if (envContent.includes('DRIVER_CHANNEL_ID=')) {
        envContent = envContent.replace(/DRIVER_CHANNEL_ID=.*/g, `DRIVER_CHANNEL_ID=${salon.id}`);
      } else {
        envContent += `\nDRIVER_CHANNEL_ID=${salon.id}`;
      }
      fs.writeFileSync(envPath, envContent);
    } catch (_) {}

    await interaction.reply({
      content: `✅ Driver répondra désormais dans ${salon} ! Attention aux dégâts... 🚗💨`,
      ephemeral: true,
    });
  },
};
