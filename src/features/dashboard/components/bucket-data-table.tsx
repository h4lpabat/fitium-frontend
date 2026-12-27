import type { DashboardGranularity, DashboardPeriod } from "../types/dashboard";
import { formatBucketAccessibleLabel } from "../utils/dashboard-period";

type BucketDataTableProps = {
  caption: string;
  granularity: DashboardGranularity;
  period: DashboardPeriod;
  valueHeaders: string[];
  rows: Array<{ bucketDate: string; values: string[] }>;
};

/** Screen-reader table behind a bar chart, with human dates (never raw ISO days). */
function BucketDataTable({ caption, granularity, period, valueHeaders, rows }: BucketDataTableProps) {
  return (
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Fecha</th>
            {valueHeaders.map((header) => (
              <th key={header} scope="col">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.bucketDate}>
              <th scope="row">{formatBucketAccessibleLabel(row.bucketDate, granularity, period)}</th>
              {row.values.map((value, index) => (
                <td key={valueHeaders[index]}>{value}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export { BucketDataTable };
