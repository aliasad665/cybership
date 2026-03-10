import { createDefaultRateController } from "./index.js";

const run = async (): Promise<void> => {
  const controller = createDefaultRateController();

  const quotes = await controller.getRates({
    shipmentId: "demo-shipment-001",
    origin: {
      name: "Warehouse A",
      addressLine1: "123 Main St",
      city: "Austin",
      stateOrProvince: "TX",
      postalCode: "78701",
      countryCode: "US"
    },
    destination: {
      name: "Customer B",
      addressLine1: "456 Market St",
      city: "San Francisco",
      stateOrProvince: "CA",
      postalCode: "94105",
      countryCode: "US"
    },
    packages: [
      {
        length: 10,
        width: 8,
        height: 4,
        dimensionUnit: "IN",
        weight: 2,
        weightUnit: "LBS",
        packagingType: "CUSTOM"
      }
    ]
  });

  console.log(JSON.stringify(quotes, null, 2));
};

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
