class BaseProvider {
  constructor({ apiKey, model }) {
    if (!apiKey) throw new Error("Missing API key");
    this.apiKey = apiKey;
    this.model = model;
  }

  async call() {
    throw new Error("Not implemented");
  }
}

module.exports = BaseProvider;
