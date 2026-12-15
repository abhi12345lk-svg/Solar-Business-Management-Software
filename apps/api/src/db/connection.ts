import mongoose from 'mongoose';
import { config } from '../config/env.js';
import { logger } from '../utils/logger.js';

export type DatabaseState = 'connected' | 'disconnected' | 'unconfigured';

export class DatabaseManager {
  private static instance: DatabaseManager;
  private isExplicitlyConnected = false;
  private connectPromise: Promise<DatabaseState> | null = null;

  private constructor() {}

  public static getInstance(): DatabaseManager {
    if (!DatabaseManager.instance) {
      DatabaseManager.instance = new DatabaseManager();
    }
    return DatabaseManager.instance;
  }

  public async connect(): Promise<DatabaseState> {
    if (mongoose.connection.readyState === 1) {
      this.isExplicitlyConnected = true;
      return 'connected';
    }
    if (this.connectPromise) {
      return this.connectPromise;
    }
    this.connectPromise = this.doConnect().finally(() => {
      this.connectPromise = null;
    });
    return this.connectPromise;
  }

  private async doConnect(): Promise<DatabaseState> {
    if (mongoose.connection.readyState === 1) {
      this.isExplicitlyConnected = true;
      return 'connected';
    }

    const uri =
      process.env.MONGODB_URI !== undefined ? process.env.MONGODB_URI : config.MONGODB_URI;
    const nodeEnv = process.env.NODE_ENV || config.NODE_ENV;

    if (!uri || uri.trim() === '') {
      const isServerlessOrVercel = Boolean(
        process.env.VERCEL ||
        process.env.VERCEL_ENV ||
        process.env.AWS_LAMBDA_FUNCTION_NAME ||
        process.env.NETLIFY
      );
      if ((nodeEnv === 'production' || nodeEnv === 'staging') && !isServerlessOrVercel) {
        throw new Error(
          'FATAL CONFIGURATION ERROR: MONGODB_URI is required in production environment.'
        );
      }
      logger.warn(
        'MONGODB_URI not configured. Operating in standalone demo/preview database mode.'
      );
      this.isExplicitlyConnected = false;
      return 'unconfigured';
    }

    try {
      // Connect to MongoDB without logging connection credentials
      const isServerless = Boolean(
        process.env.VERCEL || process.env.VERCEL_ENV || process.env.AWS_LAMBDA_FUNCTION_NAME
      );
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: isServerless ? 5000 : 20000,
        socketTimeoutMS: 45000,
        maxPoolSize: isServerless ? 10 : 20,
        autoIndex: nodeEnv !== 'production'
      });

      this.isExplicitlyConnected = true;
      logger.info({ database: mongoose.connection.name }, 'Successfully established connection to MongoDB.');
      if (process.env.QA_DATABASE_ACTIVE === 'true' && mongoose.connection.name !== process.env.QA_DATABASE_NAME) {
        throw new Error(
          `QA mode connected to "${mongoose.connection.name}" instead of "${process.env.QA_DATABASE_NAME}".`
        );
      }
      return 'connected';
    } catch (error) {
      this.isExplicitlyConnected = false;
      const message = error instanceof Error ? error.message : 'Unknown connection error';
      logger.error({ error: message }, 'Failed to establish connection to MongoDB.');
      if (nodeEnv === 'production' || nodeEnv === 'staging') {
        throw new Error(`Failed to establish connection to MongoDB: ${message}`);
      }
      return 'disconnected';
    }
  }

  public async disconnect(): Promise<void> {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      this.isExplicitlyConnected = false;
      logger.info('Disconnected from MongoDB.');
    }
  }

  public getState(): DatabaseState {
    if (!config.MONGODB_URI || config.MONGODB_URI.trim() === '') {
      return 'unconfigured';
    }
    return mongoose.connection.readyState === 1 && this.isExplicitlyConnected
      ? 'connected'
      : 'disconnected';
  }

  public isReady(): boolean {
    return this.getState() === 'connected';
  }

  /**
   * Safely synchronizes indexes on models without dropping existing data or collections.
   */
  public async syncIndexes(): Promise<void> {
    if (this.getState() !== 'connected') {
      logger.warn('Cannot synchronize indexes: Database is not connected.');
      return;
    }

    try {
      await Promise.all(
        Object.values(mongoose.models).map(async model => {
          await model.syncIndexes();
        })
      );
      logger.info('Database indexes synchronized successfully.');
    } catch (err: any) {
      logger.error({ err: err?.message }, 'Error synchronizing database indexes.');
      throw err;
    }
  }
}

export const dbManager = DatabaseManager.getInstance();
