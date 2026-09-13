function ts() {
    return new Date().toLocaleTimeString();
  }
  
  module.exports = {
    info: (tag, msg) => console.log(`[${ts()}] [${tag}] ${msg}`),
    error: (tag, msg) => console.error(`[${ts()}] [${tag}] ${msg}`),
  };