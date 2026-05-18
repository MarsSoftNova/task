# Social Sweethearts Task
A take-home task assignment for a senior fullstack developer role.

## The Assignment
Using the provided template project, implement a FastAPI endpoint that would process a string sent by a POST method.

The endpoint would combine 4 requests at once within a 5 second time window and respond with a combined string from all of the provided strings. The first request should get first characters from all the strings received (if available), the second request all the second characters from the received strings etc. The responses should preserve order in which the requests are received.

### Example
We receive the following strings in the requests:
- `"abc"`
- `"defg"`
- `"hijkl"`
- `"m"`
- `"nopq"`

The respective responses to these requests would be:
- `"adhm"`
- `"bei"`
- `"cfj"`
- `"gk"`
- `"n"`

When the 5 second timeout is reached, process all the requests regardless of how many you got so far.

### Backend
Implement the above described functionality under the `/transpose` API endpoint.

### Frontend
Create a simple test frontend application which would enable us to try your solution. We expect you to provide a general solution containing multiple inputs or text areas that would send multiple requests and display the result.

On the API boundary, implement a **typed HTTP client**, a generic fetch wrapper where return types are fully inferred from the endpoint definitions, with no use of `any` or redundant type annotations. The client should make it a type error to call an endpoint with the wrong method, payload shape, or to consume a response as the wrong type.

For the input configuration (labels, placeholders, validation rules, and any other per-field metadata) use a **config-driven approach backed by mapped types**, validated with `satisfies` rather than a loose type annotation or `as const`. The config should drive rendering directly, keeping the UI declarative and the types honest.

For styling the app please use Tailwind.

## Considerations
The code you write should be production-ready. Use your best judgement, try to impress us.

If something is unclear, do not be afraid to ask questions.

It is perfectly fine to use AI for generating code, you just need to explain how you used it, tell us about your challenges with it and maybe talk about recommendations and best practices.

We use [Docker Compose](https://docs.docker.com/compose/) for building Docker images and running the code. We use [pre-commit](https://pre-commit.com/) for running commit hooks, you can add more modules there.

Commit your code and push it to the repository.