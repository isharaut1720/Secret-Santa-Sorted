import { randomBytes, randomInt } from "node:crypto";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";

const db = DynamoDBDocumentClient.from(
  new DynamoDBClient({
    region: "ap-south-1",
    endpoint: process.env.DDB_ENDPOINT || "http://host.docker.internal:8000",
    credentials: {
      accessKeyId: "local",
      secretAccessKey: "local"
    }
  })
);
const TABLE = process.env.TABLE_NAME;

const json = (statusCode, body) => ({
  statusCode,
  headers: { "content-type": "application/json", "access-control-allow-origin": "*" },
  body: JSON.stringify(body)
});
const parse = (event) => {
  try { return event.body ? JSON.parse(event.body) : {}; } catch { return {}; }
};
const token = () => randomBytes(24).toString("hex");
const code = () => randomBytes(3).toString("hex").toUpperCase();
const groupPK = (c) => `GROUP#${c}`;
const personSK = (id) => `PERSON#${id}`;

async function groupItem(c) {
  const r = await db.send(new GetCommand({ TableName: TABLE, Key: { PK: groupPK(c), SK: "META" } }));
  return r.Item;
}
async function people(c) {
  const r = await db.send(new QueryCommand({
    TableName: TABLE, KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
    ExpressionAttributeValues: { ":pk": groupPK(c), ":prefix": "PERSON#" }
  }));
  return r.Items || [];
}
function findByToken(items, value) {
  return items.find(p => p.accessToken === value);
}
function shuffle(items) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function derangement(items) {
  if (items.length < 2) return null;
  for (let attempt = 0; attempt < 500; attempt++) {
    const recipients = shuffle(items);
    if (recipients.every((p, i) => p.id !== items[i].id)) return recipients;
  }
  return null;
}

export const handler = async (event) => {
  try {
    const method = event.requestContext?.http?.method || event.httpMethod;
    const path = event.rawPath || event.path || "";
    const body = parse(event);
    const c = (event.pathParameters?.code || "").toUpperCase();

    if (method === "POST" && path === "/groups") {
      const groupName = String(body.name || "").trim().slice(0, 50);
      if (!groupName) return json(400, { error: "Please enter a group name." });
      let newCode = code();
      for (let i = 0; i < 5 && await groupItem(newCode); i++) newCode = code();
      const organizerToken = token();
      await db.send(new PutCommand({ TableName: TABLE, Item: {
        PK: groupPK(newCode), SK: "META", groupName, organizerToken,
        status: "open", createdAt: new Date().toISOString()
      }, ConditionExpression: "attribute_not_exists(PK)" }));
      return json(201, { code: newCode, organizerToken, groupName });
    }

    if (method === "POST" && path.endsWith("/join")) {
      const g = await groupItem(c);
      if (!g) return json(404, { error: "Group not found. Check the code and try again." });
      if (g.status === "drawn") return json(409, { error: "This group has already drawn names." });
      const name = String(body.name || "").trim().slice(0, 40);
      if (!name) return json(400, { error: "Please enter your name." });
      const current = await people(c);
      if (current.length >= 30) return json(400, { error: "This demo supports up to 30 participants per group." });
      if (current.some(p => p.name.toLowerCase() === name.toLowerCase())) return json(409, { error: "That name is already in this group. Add a surname or initial." });
      const id = randomBytes(8).toString("hex");
      const participantToken = token();
      await db.send(new PutCommand({ TableName: TABLE, Item: {
        PK: groupPK(c), SK: personSK(id), id, name,
        wishlist: String(body.wishlist || "").trim().slice(0, 500),
        accessToken: participantToken, createdAt: new Date().toISOString()
      }, ConditionExpression: "attribute_not_exists(PK) AND attribute_not_exists(SK)" }));
      return json(201, { participantToken, name });
    }

    if (method === "PATCH" && path.endsWith("/me")) {
      const items = await people(c);
      const person = findByToken(items, event.headers?.["x-participant-token"] || event.headers?.["X-Participant-Token"]);
      if (!person) return json(401, { error: "Your private session was not found. Join the group again." });
      await db.send(new UpdateCommand({ TableName: TABLE, Key: { PK: groupPK(c), SK: person.SK },
        UpdateExpression: "SET wishlist = :w",
        ExpressionAttributeValues: { ":w": String(body.wishlist || "").trim().slice(0, 500) }
      }));
      return json(200, { message: "Wishlist saved." });
    }

    if (method === "POST" && path.endsWith("/draw")) {
      const g = await groupItem(c);
      if (!g) return json(404, { error: "Group not found." });
      const supplied = event.headers?.["x-organizer-token"] || event.headers?.["X-Organizer-Token"];
      if (!supplied || supplied !== g.organizerToken) return json(401, { error: "Only the group organiser can draw names." });
      if (g.status === "drawn") return json(409, { error: "Names have already been drawn." });
      const members = await people(c);
      if (members.length < 2) return json(400, { error: "At least two people must join before drawing names." });
      const recipients = derangement(members);
      if (!recipients) return json(500, { error: "Could not create a valid draw. Please try again." });
      await Promise.all(members.map((person, i) => db.send(new UpdateCommand({
        TableName: TABLE, Key: { PK: groupPK(c), SK: person.SK },
        UpdateExpression: "SET assignedTo = :a",
        ExpressionAttributeValues: { ":a": recipients[i].id }
      }))));
      await db.send(new UpdateCommand({ TableName: TABLE, Key: { PK: groupPK(c), SK: "META" },
        UpdateExpression: "SET #s = :s, drawnAt = :d",
        ExpressionAttributeNames: { "#s": "status" },
        ExpressionAttributeValues: { ":s": "drawn", ":d": new Date().toISOString() }
      }));
      return json(200, { message: "Draw complete.", assignments: true, participantCount: members.length });
    }

    if (method === "GET" && path.endsWith("/me")) {
      const items = await people(c);
      const supplied = event.headers?.["x-participant-token"] || event.headers?.["X-Participant-Token"];
      const person = findByToken(items, supplied);
      if (!person) return json(401, { error: "Your private session was not found. Join the group again." });
      const g = await groupItem(c);
      if (!person.assignedTo || g?.status !== "drawn") return json(200, { message: "The organiser has not drawn names yet." });
      const match = items.find(p => p.id === person.assignedTo);
      if (!match) return json(500, { error: "Your match could not be found." });
      return json(200, { match: { name: match.name, wishlist: match.wishlist || "" } });
    }

    return json(404, { error: "Route not found." });
  } catch (err) {
    console.error("Secret Santa API error:", err);
    return json(500, { error: "Server error. Please try again." });
  }
};
