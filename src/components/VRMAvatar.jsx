import { VRMLoaderPlugin, VRMUtils } from "@pixiv/three-vrm";
import { useAnimations, useFBX, useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { Face, Hand, Pose } from "kalidokit";
import { useControls } from "leva";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { Euler, Object3D, Quaternion, Vector3 } from "three";
import { lerp } from "three/src/math/MathUtils.js";
import { useVideoRecognition } from "../hooks/useVideoRecognition";
import { remapMixamoAnimationToVrm } from "../utils/remapMixamoAnimationToVrm";

const tmpVec3 = new Vector3();
const tmpQuat = new Quaternion();
const tmpEuler = new Euler();

export const VRMAvatar = ({avatar, ...props}) => {

    const { scene, userData } = useGLTF(`models/${avatar}`, undefined, undefined, (loader) => {
        loader.register((parser) =>{
            return new VRMLoaderPlugin(parser);
        })
    })
    const currentVrm = userData.vrm;


    const setResultsCallback = useVideoRecognition((state) => state.setResultsCallback);

    const videoElement = useVideoRecognition((state) => state.videoElement);
    const riggedFace = useRef();
    const riggedPose = useRef();
    const riggedLeftHand = useRef();
    const riggedRightHand = useRef();

    const resultsCallBack = useCallback((results) =>{
        if(!videoElement || !currentVrm){
            return;
        }
        if (results.faceLandmarks) {
            riggedFace.current = Face.solve(results.faceLandmarks, {
                runtime: "mediapipe",
                video: videoElement,
                imageSize: { width: 640, height: 480 },
                smoothBlink: false,
                blinkSettings: [0.25, 0.75],
            });
        }
        if (results.za && results.poseLandmarks) {
            riggedPose.current = Pose.solve(results.za, results.poseLandmarks, {
                runtime: "mediapipe",
                video: videoElement,
            });
        }

        if (results.leftHandLandmarks) {
            riggedRightHand.current = Hand.solve(
                results.leftHandLandmarks,
                "Right"
            );
        }
        if (results.rightHandLandmarks) {
            riggedLeftHand.current = Hand.solve(results.rightHandLandmarks, "Left");
        }

    },[videoElement, currentVrm]);

    useEffect(() => {
        setResultsCallback(resultsCallBack);
    }, [resultsCallBack]);


    const assetA = useFBX("models/animations/Swing Dancing.fbx");
    const assetB = useFBX("models/animations/Breathing Idle.fbx");
    const assetC = useFBX("models/animations/Rumba Dancing.fbx");
    const assetD = useFBX("models/animations/Standing Greeting.fbx");
    const assetE = useFBX("models/animations/Salsa Dancing.fbx");

    const animationClipA= useMemo(() => {
         const clip = remapMixamoAnimationToVrm(currentVrm, assetA);
         clip.name="Swing Dancing";
         return clip;
    }, [assetA, userData.vrm]);
    const animationClipB= useMemo(() => {
        const clip = remapMixamoAnimationToVrm(currentVrm, assetB);
        clip.name="Idle";
        return clip;
    }, [assetB, userData.vrm]);
    const animationClipC= useMemo(() => {
        const clip = remapMixamoAnimationToVrm(currentVrm, assetC);
        clip.name="Rumba Dancing";
        return clip;
    }, [assetC, userData.vrm]);
    const animationClipD= useMemo(() => {
        const clip = remapMixamoAnimationToVrm(currentVrm, assetD);
        clip.name="Greeting";
        return clip;
    }, [assetD, userData.vrm]);
    const animationClipE= useMemo(() => {
        const clip = remapMixamoAnimationToVrm(currentVrm, assetE);
        clip.name="Salsa Dancing";
        return clip;
    }, [assetE, userData.vrm]);

    const { actions } = useAnimations([animationClipA,animationClipB,animationClipC,animationClipD,animationClipE ], currentVrm.scene);
    useEffect(() => {
        if (!userData.vrm) return;
        const vrm = userData.vrm;

        userData.vrm.update(0);
        VRMUtils.removeUnnecessaryVertices(scene);
        VRMUtils.combineSkeletons(scene);
        VRMUtils.combineMorphs(vrm);


        scene.traverse((obj) => {
            if (obj.isMesh) {
                obj.material.needsUpdate = true;
                obj.frustumCulled = false;
            }
        });
    }, [userData.vrm, scene]);

    const {
        aa,
        ih,
        ee,
        oh,
        ou,
        blinkLeft,
        blinkRight,
        blink,
        angry,
        sad,
        happy,
        animation,
    } = useControls("VRM", {
        aa: { value: 0, min: 0, max: 1 },
        ih: { value: 0, min: 0, max: 1 },
        ee: { value: 0, min: 0, max: 1 },
        oh: { value: 0, min: 0, max: 1 },
        ou: { value: 0, min: 0, max: 1 },
        blinkLeft: { value: 0, min: 0, max: 1 },
        blinkRight: { value: 0, min: 0, max: 1 },
        blink: { value: 0, min: 0, max: 1 },
        angry: { value: 0, min: 0, max: 1 },
        sad: { value: 0, min: 0, max: 1 },
        happy: { value: 0, min: 0, max: 1 },
        animation: {
            options: ["None", "Idle", "Swing Dancing", "Rumba Dancing", "Greeting", "Salsa Dancing"],
            value: "Idle",
        },
    });


    useEffect(() => {
        if (animation === "None" || videoElement) {
            return;
        }
        actions[animation]?.play();
        return () => {
            actions[animation]?.stop();
        };
    }, [actions, animation, videoElement]);

    const lerpExpression = (name, value, lerpFactor) => {
        userData.vrm.expressionManager.setValue(
            name,
            lerp(userData.vrm.expressionManager.getValue(name), value, lerpFactor)
        );
    };

    const lookAtDestination = useRef(new Vector3(0, 0, 0));
    const camera = useThree((state) => state.camera);
    const lookAtTarget = useRef();
    useEffect(() => {
        lookAtTarget.current = new Object3D();
        camera.add(lookAtTarget.current);
    }, [camera]);

    const rotateBone = (
        boneName,
        value,
        slerpFactor,
        flip = {
            x: 1,
            y: 1,
            z: 1,
        }
    ) => {
        const bone = userData.vrm.humanoid.getNormalizedBoneNode(boneName);
        if (!bone) {
            console.warn(
                `Bone ${boneName} not found in VRM humanoid. Check the bone name.`
            );
            console.log("userData.vrm.humanoid.bones", userData.vrm.humanoid);
            return;
        }

        tmpEuler.set(value.x * flip.x, value.y * flip.y, value.z * flip.z);
        tmpQuat.setFromEuler(tmpEuler);
        bone.quaternion.slerp(tmpQuat, slerpFactor);
    };


    useFrame((_,delta) =>
    {
        if(!userData.vrm)
        {
            return ;
        }
        if(!videoElement) {
            userData.vrm.expressionManager.setValue("angry", angry);
            userData.vrm.expressionManager.setValue("sad", sad);
            userData.vrm.expressionManager.setValue("happy", happy);
            userData.vrm.expressionManager.setValue("aa", aa);
            userData.vrm.expressionManager.setValue("ih", ih);
            userData.vrm.expressionManager.setValue("ou", ou);
            userData.vrm.expressionManager.setValue("ee", ee);
            userData.vrm.expressionManager.setValue("oh", oh);
            userData.vrm.expressionManager.setValue("blinkLeft", blinkLeft);
            userData.vrm.expressionManager.setValue("blinkRight", blinkRight);
            userData.vrm.expressionManager.setValue("blink", blink);
        }
        else {
            if(riggedFace.current)
            {
                userData.vrm.expressionManager.setValue("aa", riggedFace.current.mouth.shape.A);
                userData.vrm.expressionManager.setValue("ih", riggedFace.current.mouth.shape.I);
                userData.vrm.expressionManager.setValue("ou", riggedFace.current.mouth.shape.O);
                userData.vrm.expressionManager.setValue("ee", riggedFace.current.mouth.shape.E);
                userData.vrm.expressionManager.setValue("oh", riggedFace.current.mouth.shape.U);
                userData.vrm.expressionManager.setValue("blinkLeft", 1-riggedFace.current.eye.l);
                userData.vrm.expressionManager.setValue("blinkRight", 1-riggedFace.current.eye.r);
            }
            if (lookAtTarget.current) {
                userData.vrm.lookAt.target = lookAtTarget.current;
                lookAtDestination.current.set(
                    -2 * riggedFace.current.pupil.x,
                    2 * riggedFace.current.pupil.y,
                    0
                );
                lookAtTarget.current.position.lerp(
                    lookAtDestination.current,
                    delta * 5
                );
            }

            // Body
            rotateBone("neck", riggedFace.current.head, delta * 5, {
                x: 0.7,
                y: 0.7,
                z: 0.7,
            });
        }
        if (riggedPose.current) {
            rotateBone("chest", riggedPose.current.Spine, delta * 5, {
                x: 0.3,
                y: 0.3,
                z: 0.3,
            });
            rotateBone("spine", riggedPose.current.Spine, delta * 5, {
                x: 0.3,
                y: 0.3,
                z: 0.3,
            });
            rotateBone("hips", riggedPose.current.Hips.rotation, delta * 5, {
                x: 0.7,
                y: 0.7,
                z: 0.7,
            });

            // LEFT ARM
            rotateBone("leftUpperArm", riggedPose.current.LeftUpperArm, delta * 5);
            rotateBone("leftLowerArm", riggedPose.current.LeftLowerArm, delta * 5);
            // RIGHT ARM
            rotateBone("rightUpperArm", riggedPose.current.RightUpperArm, delta * 5);
            rotateBone("rightLowerArm", riggedPose.current.RightLowerArm, delta * 5);

            if (riggedLeftHand.current) {
                rotateBone(
                    "leftHand",
                    {
                        z: riggedPose.current.LeftHand.z,
                        y: riggedLeftHand.current.LeftWrist.y,
                        x: riggedLeftHand.current.LeftWrist.x,
                    },
                    delta * 12
                );
                rotateBone(
                    "leftRingProximal",
                    riggedLeftHand.current.LeftRingProximal,
                    delta * 12
                );
                rotateBone(
                    "leftRingIntermediate",
                    riggedLeftHand.current.LeftRingIntermediate,
                    delta * 12
                );
                rotateBone(
                    "leftRingDistal",
                    riggedLeftHand.current.LeftRingDistal,
                    delta * 12
                );
                rotateBone(
                    "leftIndexProximal",
                    riggedLeftHand.current.LeftIndexProximal,
                    delta * 12
                );
                rotateBone(
                    "leftIndexIntermediate",
                    riggedLeftHand.current.LeftIndexIntermediate,
                    delta * 12
                );
                rotateBone(
                    "leftIndexDistal",
                    riggedLeftHand.current.LeftIndexDistal,
                    delta * 12
                );
                rotateBone(
                    "leftMiddleProximal",
                    riggedLeftHand.current.LeftMiddleProximal,
                    delta * 12
                );
                rotateBone(
                    "leftMiddleIntermediate",
                    riggedLeftHand.current.LeftMiddleIntermediate,
                    delta * 12
                );
                rotateBone(
                    "leftMiddleDistal",
                    riggedLeftHand.current.LeftMiddleDistal,
                    delta * 12
                );
                rotateBone(
                    "leftThumbProximal",
                    riggedLeftHand.current.LeftThumbProximal,
                    delta * 12
                );
                rotateBone(
                    "leftThumbMetacarpal",
                    riggedLeftHand.current.LeftThumbIntermediate,
                    delta * 12
                );
                rotateBone(
                    "leftThumbDistal",
                    riggedLeftHand.current.LeftThumbDistal,
                    delta * 12
                );
                rotateBone(
                    "leftLittleProximal",
                    riggedLeftHand.current.LeftLittleProximal,
                    delta * 12
                );
                rotateBone(
                    "leftLittleIntermediate",
                    riggedLeftHand.current.LeftLittleIntermediate,
                    delta * 12
                );
                rotateBone(
                    "leftLittleDistal",
                    riggedLeftHand.current.LeftLittleDistal,
                    delta * 12
                );
            }

            if (riggedRightHand.current) {
                rotateBone(
                    "rightHand",
                    {
                        z: riggedPose.current.RightHand.z,
                        y: riggedRightHand.current.RightWrist.y,
                        x: riggedRightHand.current.RightWrist.x,
                    },
                    delta * 12
                );
                rotateBone(
                    "rightRingProximal",
                    riggedRightHand.current.RightRingProximal,
                    delta * 12
                );
                rotateBone(
                    "rightRingIntermediate",
                    riggedRightHand.current.RightRingIntermediate,
                    delta * 12
                );
                rotateBone(
                    "rightRingDistal",
                    riggedRightHand.current.RightRingDistal,
                    delta * 12
                );
                rotateBone(
                    "rightIndexProximal",
                    riggedRightHand.current.RightIndexProximal,
                    delta * 12
                );
                rotateBone(
                    "rightIndexIntermediate",
                    riggedRightHand.current.RightIndexIntermediate,
                    delta * 12
                );
                rotateBone(
                    "rightIndexDistal",
                    riggedRightHand.current.RightIndexDistal,
                    delta * 12
                );
                rotateBone(
                    "rightMiddleProximal",
                    riggedRightHand.current.RightMiddleProximal,
                    delta * 12
                );
                rotateBone(
                    "rightMiddleIntermediate",
                    riggedRightHand.current.RightMiddleIntermediate,
                    delta * 12
                );
                rotateBone(
                    "rightMiddleDistal",
                    riggedRightHand.current.RightMiddleDistal,
                    delta * 12
                );
                rotateBone(
                    "rightThumbProximal",
                    riggedRightHand.current.RightThumbProximal,
                    delta * 12
                );
                rotateBone(
                    "rightThumbMetacarpal",
                    riggedRightHand.current.RightThumbIntermediate,
                    delta * 12
                );
                rotateBone(
                    "rightThumbDistal",
                    riggedRightHand.current.RightThumbDistal,
                    delta * 12
                );
                rotateBone(
                    "rightLittleProximal",
                    riggedRightHand.current.RightLittleProximal,
                    delta * 12
                );
                rotateBone(
                    "rightLittleIntermediate",
                    riggedRightHand.current.RightLittleIntermediate,
                    delta * 12
                );
                rotateBone(
                    "rightLittleDistal",
                    riggedRightHand.current.RightLittleDistal,
                    delta * 12
                );
            }
        }
        userData.vrm.update(delta);
    });


    return (
        <group {...props}>
            <primitive object={scene} rotation-y={Math.PI}/>

        </group>
    )
}