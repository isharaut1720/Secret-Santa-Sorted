# Secret Santa, Sorted 🎁

A small Christmas gift-exchange app built for the WeMakeDevs winter hackathon. It lets an organiser create a group, friends join with a code, add wishlists, and privately reveal their Secret Santa match.

## Included
- React + Vite frontend
- AWS Lambda backend (Node.js 22)
- Amazon API Gateway HTTP API
- Amazon DynamoDB single-table storage
- AWS SAM deployment template
- Private participant and organiser tokens (stored in the current browser)

## Important hackathon reminder
Build and submit this as your own new work within the hackathon window. Review the code, understand it, customise the UI, test it, and make your own Git commits during the event. Credit any external code/assets you add. Do not claim work you did not do. List any AI coding tools used in your submission.

## 1. What you need
- Node.js 20 or newer
- Git
- An AWS account
- AWS CLI configured with your own AWS credentials
- AWS SAM CLI

Never paste AWS access keys into this project or share them with anyone.

## 2. Run the frontend locally
Open a terminal in this project folder:

```bash
npm install
npm run dev
```

The page opens at the local URL shown by Vite. The forms will need the AWS API deployed in step 3 before they can save real data.

## 3. Deploy the AWS backend
From the project folder:

```bash
cd backend
sam build
sam deploy --guided
```

During the guided deployment:
- Stack Name: `secret-santa-sorted`
- AWS Region: choose a nearby region, e.g. `ap-south-1` (Mumbai)
- Confirm changes: `Y`
- Allow SAM to create IAM roles: `Y`
- Save arguments to configuration file: `Y`

When deployment finishes, copy the `ApiUrl` output. It looks like:
`https://xxxxxxxxxx.execute-api.ap-south-1.amazonaws.com`

If `sam` or `aws` commands are not found, install AWS CLI and AWS SAM CLI first and configure the AWS CLI with your own account. Do not send credentials in chat.

## 4. Connect the frontend to AWS
Go back to the main project folder (one level above `backend`). Create a file named `.env` and add:

```env
VITE_API_URL=https://YOUR_API_ID.execute-api.ap-south-1.amazonaws.com
```

Replace the example value with your actual `ApiUrl` output. Then restart the frontend:

```bash
cd ..
npm install
npm run dev
```

## 5. Test the complete flow
Use two separate browsers or one normal and one private/incognito window:

1. In browser A, create a group. Copy the group code.
2. In browser B, choose Join a group, enter the code and a name.
3. Add a wishlist and join.
4. Join at least one more participant (a Secret Santa draw needs at least 2 people).
5. In browser A, click **Draw Secret Santa names**.
6. In each participant's browser, click **Reveal my Secret Santa match**.

The app stores the private access token in that browser's local storage. If you clear browser storage or switch devices, that participant must join again. For a real public launch, add stronger authentication, rate limiting, organiser controls and recovery.

## 6. Deploy the website
For the hackathon, the easiest route is AWS Amplify Hosting:
1. Push this project to a public GitHub repository.
2. Open AWS Amplify in the AWS Console and choose **Host web app**.
3. Connect the GitHub repository and select the branch.
4. Build settings: build command `npm run build`; output directory `dist`.
5. Add environment variable `VITE_API_URL` with the API Gateway URL.
6. Deploy and open the Amplify URL.

If you change `VITE_API_URL`, redeploy the frontend so the build uses the new value.

## 7. Suggested GitHub README/demo checklist
Show these in your 3-minute demo:
- Create a group and display the generated group code.
- Join from a second browser with another participant.
- Add a wishlist.
- Draw names as the organiser.
- Reveal a match from the participant browser.
- Briefly show AWS API Gateway, Lambda and DynamoDB in the AWS Console.

Explain that AWS API Gateway routes requests to Lambda, and Lambda stores group and participant data in DynamoDB.

## API routes
- `POST /groups` — create a group
- `POST /groups/{code}/join` — join a group
- `PATCH /groups/{code}/me` — update your wishlist
- `POST /groups/{code}/draw` — organiser draws names
- `GET /groups/{code}/me` — reveal your own match

## Known limitations
This is a hackathon MVP, not a production-ready gift-exchange service. It uses browser-stored access tokens rather than full account authentication. Group membership and draw operations are designed for a small demo. Do not store sensitive personal information in wishlists.
