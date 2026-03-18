import { useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther } from "viem";
import { CONTRACTS, CHAIN_ID } from "./contracts.js";

const TASK_ESCROW_ABI = [
  {
    name: "createTaskETH",
    type: "function",
    stateMutability: "payable",
    inputs: [
      { name: "agentId", type: "uint256" },
      { name: "metadataUri", type: "string" },
    ],
    outputs: [{ name: "taskId", type: "uint256" }],
  },
  {
    name: "approveTask",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "taskId", type: "uint256" },
      { name: "rating", type: "uint8" },
    ],
    outputs: [],
  },
  {
    name: "disputeTask",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "taskId", type: "uint256" }],
    outputs: [],
  },
] as const;

export function useCreateTask() {
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
    chainId: CHAIN_ID,
  });

  function createTask(agentId: number, metadataUri: string, depositEth: string) {
    writeContract({
      address: CONTRACTS.taskEscrow as `0x${string}`,
      abi: TASK_ESCROW_ABI,
      functionName: "createTaskETH",
      args: [BigInt(agentId), metadataUri],
      value: parseEther(depositEth),
      chainId: CHAIN_ID,
    });
  }

  return { createTask, hash, isPending, isConfirming, isSuccess, error, reset };
}

export function useApproveTask() {
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
    chainId: CHAIN_ID,
  });

  function approveTask(taskId: number, rating: number) {
    writeContract({
      address: CONTRACTS.taskEscrow as `0x${string}`,
      abi: TASK_ESCROW_ABI,
      functionName: "approveTask",
      args: [BigInt(taskId), rating],
      chainId: CHAIN_ID,
    });
  }

  return { approveTask, hash, isPending, isConfirming, isSuccess, error, reset };
}

export function useDisputeTask() {
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
    chainId: CHAIN_ID,
  });

  function disputeTask(taskId: number) {
    writeContract({
      address: CONTRACTS.taskEscrow as `0x${string}`,
      abi: TASK_ESCROW_ABI,
      functionName: "disputeTask",
      args: [BigInt(taskId)],
      chainId: CHAIN_ID,
    });
  }

  return { disputeTask, hash, isPending, isConfirming, isSuccess, error, reset };
}
