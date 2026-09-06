const path = require('path');

module.exports = {
  target: 'node',
  mode: 'development',
  entry: path.resolve(__dirname, 'src/main.ts'),
  output: {
    filename: 'main.js',
    path: path.resolve(__dirname, '../../dist/apps/server'),
  },
  resolve: {
    extensions: ['.ts', '.js', '.json'],
  },
  module: {
    rules: [
      {
        test: /\.ts$/,
        use: 'ts-loader',
        exclude: /node_modules/,
      },
    ],
  },
  node: {
    __dirname: false,
    __filename: false,
  },
};