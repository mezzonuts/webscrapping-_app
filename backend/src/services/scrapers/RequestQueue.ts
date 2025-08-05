import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { ProxyService } from './proxy.service';

export interface RequestQueueOptions {
  concurrency?: number;
  delayBetweenRequests?: number;
  maxRetries?: number;
  proxyService?: ProxyService;
  useProxy?: boolean;
}

export class RequestQueue {
  private queue: { url: string; options: AxiosRequestConfig; retries: number }[] = [];
  private activeRequests = 0;
  private options: RequestQueueOptions;
  private axios: AxiosInstance;
  private proxyService: ProxyService;

  constructor(options: RequestQueueOptions = {}) {
    this.options = {
      concurrency: 5,
      delayBetweenRequests: 1000,
      maxRetries: 3,
      useProxy: true,
      ...options,
    };

    this.axios = axios.create();
    this.proxyService = this.options.proxyService || new ProxyService();
  }

  public async add(url: string, options: AxiosRequestConfig = {}): Promise<any> {
    return new Promise((resolve, reject) => {
      this.queue.push({ url, options, retries: 0 });
      this.processQueue(resolve, reject);
    });
  }

  private async processQueue(resolve: (value: any) => void, reject: (reason?: any) => void) {
    if (this.activeRequests >= this.options.concurrency! || this.queue.length === 0) {
      return;
    }

    const request = this.queue.shift();
    if (!request) {
      return;
    }

    this.activeRequests++;

    try {
      const response = await this.executeRequest(request.url, request.options);
      resolve(response);
    } catch (error) {
      if (request.retries < this.options.maxRetries!) {
        request.retries++;
        this.queue.unshift(request); // Add back to the front of the queue for retry
      } else {
        reject(error);
      }
    } finally {
      this.activeRequests--;
      setTimeout(() => this.processQueue(resolve, reject), this.options.delayBetweenRequests);
    }
  }

  private async executeRequest(url: string, options: AxiosRequestConfig) {
    const requestConfig = { ...options };

    if (this.options.useProxy) {
      const proxy = this.proxyService.getNextProxy();
      if (proxy) {
        requestConfig.proxy = {
          host: proxy.host,
          port: proxy.port,
          auth: proxy.auth,
        };
      }
    }

    try {
      const response = await this.axios(url, requestConfig);
      return response.data;
    } catch (error) {
      if (this.options.useProxy) {
        this.proxyService.rotateProxy();
      }
      throw error;
    }
  }
}
