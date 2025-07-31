export interface ProxyConfig {
  host: string;
  port: number;
  auth?: {
    username: string;
    password: string;
  };
  protocol?: 'http' | 'https' | 'socks4' | 'socks5';
}

export class ProxyService {
  private proxies: ProxyConfig[] = [];
  private currentIndex: number = 0;
  private initialized: boolean = false;

  constructor() {
    this.loadProxies();
  }

  private loadProxies() {
    // Load proxies from environment variables or config file
    // Example format: PROXY_HOST:PORT:USERNAME:PASSWORD
    const proxyString = process.env.PROXY_LIST || '';
    
    if (proxyString) {
      this.proxies = proxyString.split(',').map(proxy => {
        const [host, port, username, password] = proxy.split(':');
        return {
          host,
          port: parseInt(port, 10),
          ...(username && password && {
            auth: {
              username,
              password
            }
          })
        };
      });
    }
    
    this.initialized = true;
  }

  public getNextProxy(): ProxyConfig | null {
    if (this.proxies.length === 0) {
      return null;
    }
    
    const proxy = this.proxies[this.currentIndex];
    this.currentIndex = (this.currentIndex + 1) % this.proxies.length;
    return proxy;
  }

  public rotateProxy() {
    if (this.proxies.length > 0) {
      this.currentIndex = (this.currentIndex + 1) % this.proxies.length;
    }
  }

  public addProxy(proxy: ProxyConfig) {
    this.proxies.push(proxy);
  }

  public removeProxy(proxy: ProxyConfig) {
    this.proxies = this.proxies.filter(
      p => !(p.host === proxy.host && p.port === proxy.port)
    );
  }

  public getProxyCount(): number {
    return this.proxies.length;
  }

  public isInitialized(): boolean {
    return this.initialized;
  }
}
