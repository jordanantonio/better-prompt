import { slugify } from './download';

describe('slugify', () => {
  it('makes safe file names', () => {
    expect(slugify('Add a CSV export for invoices in React…')).toBe('add-a-csv-export-for-invoices-in-react');
    expect(slugify('RFC: Café  queue / workers')).toBe('rfc-cafe-queue-workers');
    expect(slugify('!!!')).toBe('prompt');
    expect(slugify('x'.repeat(100))).toHaveLength(60);
  });
});
