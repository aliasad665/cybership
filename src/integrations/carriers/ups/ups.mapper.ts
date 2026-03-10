import { compactAddressLines } from "../../../common/helpers/address.helper.js";
import { toArray } from "../../../common/helpers/array.helper.js";
import type { RateQuote, RateRequest } from "../../../models/rate.types.js";
import type { UpsRateRequest, UpsRateResponse } from "./ups.types.js";

const packagingMap: Record<string, string> = {
  CUSTOM: "02",
  UPS_SMALL_BOX: "2a",
  UPS_MEDIUM_BOX: "2b"
};

const dimensionUomMap: Record<string, string> = {
  IN: "IN",
  CM: "CM"
};

const weightUomMap: Record<string, string> = {
  LBS: "LBS",
  KGS: "KGS"
};

export const toUpsRateRequest = (request: RateRequest): UpsRateRequest => {
  return {
    RateRequest: {
      Request: {
        RequestOption: "Rate",
        TransactionReference: {
          CustomerContext: request.shipmentId
        }
      },
      Shipment: {
        Shipper: {
          Name: request.origin.name,
          Address: {
            AddressLine: compactAddressLines(request.origin.addressLine1, request.origin.addressLine2),
            City: request.origin.city,
            StateProvinceCode: request.origin.stateOrProvince,
            PostalCode: request.origin.postalCode,
            CountryCode: request.origin.countryCode
          }
        },
        ShipTo: {
          Name: request.destination.name,
          Address: {
            AddressLine: compactAddressLines(request.destination.addressLine1, request.destination.addressLine2),
            City: request.destination.city,
            StateProvinceCode: request.destination.stateOrProvince,
            PostalCode: request.destination.postalCode,
            CountryCode: request.destination.countryCode
          }
        },
        Service: request.serviceLevel ? { Code: request.serviceLevel } : undefined,
        Package: request.packages.map((pkg) => ({
          PackagingType: { Code: packagingMap[pkg.packagingType] ?? "02" },
          Dimensions: {
            UnitOfMeasurement: { Code: dimensionUomMap[pkg.dimensionUnit] },
            Length: String(pkg.length),
            Width: String(pkg.width),
            Height: String(pkg.height)
          },
          PackageWeight: {
            UnitOfMeasurement: { Code: weightUomMap[pkg.weightUnit] },
            Weight: String(pkg.weight)
          }
        })),
        ShipmentRatingOptions: {
          NegotiatedRatesIndicator: "Y"
        }
      }
    }
  };
};

export const fromUpsRateResponse = (response: UpsRateResponse): RateQuote[] => {
  const shipments = toArray(response.RateResponse.RatedShipment);

  return shipments.map((shipment) => ({
    carrier: "UPS",
    serviceCode: shipment.Service.Code,
    serviceName: shipment.Service.Description ?? `UPS ${shipment.Service.Code}`,
    deliveryDays: shipment.GuaranteedDelivery?.BusinessDaysInTransit
      ? Number(shipment.GuaranteedDelivery.BusinessDaysInTransit)
      : null,
    totalCharge: {
      amount: Number(shipment.TotalCharges.MonetaryValue),
      currency: shipment.TotalCharges.CurrencyCode
    },
    negotiatedCharge: shipment.NegotiatedRateCharges
      ? {
          amount: Number(shipment.NegotiatedRateCharges.TotalCharge.MonetaryValue),
          currency: shipment.NegotiatedRateCharges.TotalCharge.CurrencyCode
        }
      : null,
    raw: shipment
  }));
};