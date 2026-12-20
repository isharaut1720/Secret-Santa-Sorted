import {
  DynamoDBClient,
  CreateTableCommand,
  waitUntilTableExists
} from "@aws-sdk/client-dynamodb";

const client = new DynamoDBClient({
  region: "ap-south-1",
  endpoint: "http://127.0.0.1:8000",
  credentials: {
    accessKeyId: "local",
    secretAccessKey: "local"
  }
});

try {
  await client.send(new CreateTableCommand({
    TableName: "SecretSantaTable",
    BillingMode: "PAY_PER_REQUEST",
    AttributeDefinitions: [
      { AttributeName: "PK", AttributeType: "S" },
      { AttributeName: "SK", AttributeType: "S" }
    ],
    KeySchema: [
      { AttributeName: "PK", KeyType: "HASH" },
      { AttributeName: "SK", KeyType: "RANGE" }
    ]
  }));

  await waitUntilTableExists(
    { client, minDelay: 1, maxWaitTime: 60 },
    { TableName: "SecretSantaTable" }
  );

  console.log("DynamoDB table created successfully!");
} catch (error) {
  if (error.name === "ResourceInUseException") {
    console.log("DynamoDB table already exists!");
  } else {
    console.error(error);
  }
}