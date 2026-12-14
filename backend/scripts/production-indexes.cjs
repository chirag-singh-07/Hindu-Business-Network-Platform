const { NestFactory } = require('@nestjs/core');
const { getConnectionToken } = require('@nestjs/mongoose');
const { AppModule } = require('../dist/app.module');

async function prepare() {
  if (process.env.NODE_ENV !== 'production') throw Error('Expected production');
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
    abortOnError: false,
  });
  try {
    const db = app.get(getConnectionToken());
    const hello = await db.db.admin().command({ hello: 1 });
    if (!hello.setName && hello.msg !== 'isdbgrid')
      throw Error('MongoDB must support transactions');
    for (const model of Object.values(db.models)) {
      console.log('Creating missing indexes for', model.modelName);
      await model.createIndexes();
    }
  } finally {
    await app.close();
  }
}
prepare().catch((error) => {
  console.error('Index preparation failed. Check replica set, permissions, connection and unique constraints.', error.code ?? error.name);
  process.exitCode = 1;
});
