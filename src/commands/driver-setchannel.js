const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { pool } = require('../database/db');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('driver-setchannel')
    .setDescription('Configurer le salon où Driver répond. (Propriétaire uniquement)')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addChannelOption((o) =>
      o.setName('salon').setDescription('Salon dédié à Driver (vide = désactiver)').setRequired(false)
    ),

  async execute(interaction) {
    if (interaction.guild.ownerId !== interaction.user.id)
      return interaction.reply({ content: '❌ Seul le propriétaire peut configurer Driver.', ephemeral: true });

    const channel = interaction.options.getChannel('salon');

    await pool.query(
      `INSERT INTO driver_config (guild_id, channel_id) VALUES ($1, $2)
       ON CONFLICT (guild_id) DO UPDATE SET channel_id = $2`,
      [interaction.guild.id, channel?.id ?? null]
    );

    await interaction.reply({
      content: channel
        ? `✅ Driver répondra dans ${channel}. Qu'est-ce que vous voulez encore... 🙄`
        : '✅ Driver a été désactivé. Bon débarras.',
      ephemeral: true,
    });
  },
};
