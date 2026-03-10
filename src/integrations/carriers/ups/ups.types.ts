import { z } from "zod";

import { upsRateResponseSchema } from "./ups.schemas.js";

export type UpsRateResponse = z.infer<typeof upsRateResponseSchema>;

export interface UpsRateRequest {
  RateRequest: {
    Request: {
      RequestOption: string;
      TransactionReference: {
        CustomerContext: string;
      };
    };
    Shipment: {
      Shipper: {
        Name: string;
        Address: {
          AddressLine: string[];
          City: string;
          StateProvinceCode: string;
          PostalCode: string;
          CountryCode: string;
        };
      };
      ShipTo: {
        Name: string;
        Address: {
          AddressLine: string[];
          City: string;
          StateProvinceCode: string;
          PostalCode: string;
          CountryCode: string;
        };
      };
      Service?: {
        Code: string;
      };
      Package: Array<{
        PackagingType: { Code: string };
        Dimensions: {
          UnitOfMeasurement: { Code: string };
          Length: string;
          Width: string;
          Height: string;
        };
        PackageWeight: {
          UnitOfMeasurement: { Code: string };
          Weight: string;
        };
      }>;
      ShipmentRatingOptions?: {
        NegotiatedRatesIndicator: string;
      };
    };
  };
}