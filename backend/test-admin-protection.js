const loginResponse = await fetch("http://localhost:4200/graphql", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    query: `
      mutation {
        login(
          email: "testcustomer@example.com"
          password: "TestPass123!"
        ) {
          token
        }
      }
    `,
  }),
});

const loginResult = await loginResponse.json();
const token = loginResult.data?.login?.token;

if (!token) {
  console.log("Login failed:", loginResult);
  process.exit(1);
}

const response = await fetch("http://localhost:4200/graphql", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  },
  body: JSON.stringify({
    query: `
      mutation {
        createProduct(
          input: {
            name: "Test Product"
            categoryId: "000000000000000000000000"
            basePrice: 100
          }
        ) {
          id
        }
      }
    `,
  }),
});

const result = await response.json();

console.log("CUSTOMER PRODUCT-PROTECTION TEST:");
console.log(JSON.stringify(result, null, 2));