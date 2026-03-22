module.exports = {
  name: 'ready',
  once: true,
  async execute(client) {
    console.log(`🚗 Driver connecté en tant que ${client.user.tag}`);
    client.user.setActivity('🏎️ Vanda Electric Dendrobium', { type: 0 });
  },
};
