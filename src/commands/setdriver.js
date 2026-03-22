const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { setDriverChannel } = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setdriver')
    .setDescription('Configurer le salon de Driver.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption(o =>
      o.setName('salon').setDescription('Salon dédié à Driver').setRequired(true)
    ),

  async execute(interaction) {
    const channel = interaction.options.getChannel('salon');
    setDriverChannel(interaction.guild.id, channel.id);
    await interaction.reply({
      content: `✅ Driver sera actif dans ${channel} !`,
      ephemeral: true,
    });
  },
};
