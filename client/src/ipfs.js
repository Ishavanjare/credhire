import axios from "axios";

export const uploadToIPFS = async (file) => {
  try {
    const formData = new FormData();

    formData.append("file", file);

    const res = await axios.post(
      "https://api.pinata.cloud/pinning/pinFileToIPFS",
      formData,
      {
        maxBodyLength: "Infinity",
        headers: {
          "Content-Type": "multipart/form-data",
          pinata_api_key: "1c5097cd51c5a9fe7ba7",
          pinata_secret_api_key:
            "c5b1d8541b0f0f2f56e0f8f521194c9c62199fec0f94c5aaa3f6e0a7a5aedb09",
        },
      },
    );

    const hash = res.data.IpfsHash;

    return {
      hash: hash,
      url: `https://gateway.pinata.cloud/ipfs/${hash}`,
    };
  } catch (err) {
    console.error("IPFS Upload Error:", err);
    return { hash: "", url: "" };
  }
};
