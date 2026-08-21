import { AmazonScraper } from './amazon.js';
import { IherbScraper } from './iherb.js';

export const AUTO_SCRAPERS = {
  amazon: new AmazonScraper(),
  iherb: new IherbScraper()
};
