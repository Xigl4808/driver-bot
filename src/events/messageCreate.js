const { getDriverChannel } = require('../config');
const { getDriverResponse } = require('../driver');

module.exports = {
  name: 'messageCreate',
  async execute(message, client) {
    // Ignorer les bots
    if (message.author.bot) return;
    if (!message.guild) return;

    // Vérifier si on est dans le bon salon
    const driverChannelId = getDriverChannel(message.guild.id);
    if (!driverChannelId || message.channel.id !== driverChannelId) return;

    // Indicateur de frappe
    await message.channel.sendTyping();

    try {
      const reply = await getDriverResponse(
        message.guild.id,
        message.channel.id,
        message.author.id,
        message.author.username,
        message.content
      );

      await message.reply(reply);
    } catch (e) {
      console.error('❌ Erreur Driver :', e);
      await message.reply("...j'ai eu un bug. Comme si la Dendrobium pouvait avoir un bug, elle. Bref.");
    }
  },
};
