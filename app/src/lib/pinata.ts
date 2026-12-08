export async function pinFile(file: File, jwt: string): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  form.append("pinataOptions", JSON.stringify({ cidVersion: 1 }));
  const res = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
    method: "POST",
    headers: { Authorization: `Bearer ${jwt}` },
    body: form,
  });
  if (!res.ok) throw new Error(`Pinata upload failed: ${res.status} ${await res.text()}`);
  const json = (await res.json()) as { IpfsHash: string };
  return json.IpfsHash;
}

export const gatewayUrl = (cid: string) => `https://ipfs.io/ipfs/${cid}`;
