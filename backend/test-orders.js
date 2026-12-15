const endpoint = "http://localhost:4200/graphql";

const email = "sumadevadiga74@gmail.com";

const password = process.env.ADMIN_PASSWORD;

if (!password) {
  console.log("ADMIN_PASSWORD is not set.");
  process.exit(1);
}

// Step 1: Login
const loginResponse = await fetch(endpoint, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    query: `
      mutation Login($email: String!, $password: String!) {
        login(email: $email, password: $password) {
          token
          user {
            name
            role
          }
        }
      }
    `,
    variables: { email, password },
  }),
});

const loginResult = await loginResponse.json();

if (loginResult.errors) {
  console.log("Login failed:", loginResult.errors[0].message);
  process.exit(1);
}

const token = loginResult.data.login.token;

console.log("Logged in as:", loginResult.data.login.user.role);

// Step 2: Fetch orders
const ordersResponse = await fetch(endpoint, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  },
  body: JSON.stringify({
    query: `
      query {
        orders {
          id
          orderNumber
          customer {
            name
            email
          }
          totalAmount
          paymentStatus
          orderStatus
          createdAt
        }
      }
    `,
  }),
});

const ordersResult = await ordersResponse.json();

console.log("ORDERS API RESULT:");
console.log(JSON.stringify(ordersResult, null, 2));