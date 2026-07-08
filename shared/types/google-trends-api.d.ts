/** Minimal ambient types for the untyped `google-trends-api` package. */
declare module "google-trends-api" {
  interface RelatedQueriesOptions {
    keyword: string;
    geo?: string;
    hl?: string;
    startTime?: Date;
    endTime?: Date;
  }
  interface InterestOptions {
    keyword: string | string[];
    geo?: string;
    hl?: string;
    startTime?: Date;
    endTime?: Date;
  }
  const googleTrends: {
    relatedQueries(opts: RelatedQueriesOptions): Promise<string>;
    relatedTopics(opts: RelatedQueriesOptions): Promise<string>;
    interestOverTime(opts: InterestOptions): Promise<string>;
    dailyTrends(opts: { geo?: string; trendDate?: Date }): Promise<string>;
  };
  export default googleTrends;
}
