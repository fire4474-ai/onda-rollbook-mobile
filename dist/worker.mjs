// ONDA independent 3.2 · offline package. Bundled Zod 3.25.76, see ZOD-LICENSE.
const ZOD=(()=>{var ur=Object.defineProperty;var fr=(t,e)=>{for(var n in e)ur(t,n,{get:e[n],enumerable:!0})};var g={};fr(g,{BRAND:()=>Ur,DIRTY:()=>et,EMPTY_PATH:()=>gr,INVALID:()=>M,NEVER:()=>Eo,OK:()=>be,ParseStatus:()=>ye,Schema:()=>F,ZodAny:()=>Ze,ZodArray:()=>He,ZodBigInt:()=>nt,ZodBoolean:()=>st,ZodBranded:()=>Ut,ZodCatch:()=>pt,ZodDate:()=>rt,ZodDefault:()=>mt,ZodDiscriminatedUnion:()=>Gt,ZodEffects:()=>De,ZodEnum:()=>ut,ZodError:()=>Se,ZodFirstPartyTypeKind:()=>I,ZodFunction:()=>Qt,ZodIntersection:()=>ct,ZodIssueCode:()=>O,ZodLazy:()=>dt,ZodLiteral:()=>lt,ZodMap:()=>Ot,ZodNaN:()=>Dt,ZodNativeEnum:()=>ft,ZodNever:()=>Ne,ZodNull:()=>it,ZodNullable:()=>Le,ZodNumber:()=>tt,ZodObject:()=>xe,ZodOptional:()=>Oe,ZodParsedType:()=>N,ZodPipeline:()=>Bt,ZodPromise:()=>Je,ZodReadonly:()=>ht,ZodRecord:()=>qt,ZodSchema:()=>F,ZodSet:()=>Tt,ZodString:()=>Ke,ZodSymbol:()=>xt,ZodTransformer:()=>De,ZodTuple:()=>Ie,ZodType:()=>F,ZodUndefined:()=>ot,ZodUnion:()=>at,ZodUnknown:()=>We,ZodVoid:()=>Rt,addIssueToContext:()=>D,any:()=>Zr,array:()=>Gr,bigint:()=>Hr,boolean:()=>ms,coerce:()=>_o,custom:()=>ls,date:()=>zr,datetimeRegex:()=>cs,defaultErrorMap:()=>Be,discriminatedUnion:()=>to,effect:()=>po,enum:()=>uo,function:()=>ao,getErrorMap:()=>_t,getParsedType:()=>Me,instanceof:()=>Fr,intersection:()=>no,isAborted:()=>Xt,isAsync:()=>Et,isDirty:()=>Yt,isValid:()=>$e,late:()=>Br,lazy:()=>co,literal:()=>lo,makeIssue:()=>Pt,map:()=>oo,nan:()=>Wr,nativeEnum:()=>fo,never:()=>Xr,null:()=>Kr,nullable:()=>go,number:()=>fs,object:()=>qr,objectUtil:()=>kn,oboolean:()=>vo,onumber:()=>ko,optional:()=>ho,ostring:()=>bo,pipeline:()=>wo,preprocess:()=>yo,promise:()=>mo,quotelessJson:()=>mr,record:()=>ro,set:()=>io,setErrorMap:()=>hr,strictObject:()=>Qr,string:()=>us,symbol:()=>Vr,transformer:()=>po,tuple:()=>so,undefined:()=>$r,union:()=>eo,unknown:()=>Jr,util:()=>$,void:()=>Yr});var $;(function(t){t.assertEqual=r=>{};function e(r){}t.assertIs=e;function n(r){throw new Error}t.assertNever=n,t.arrayToEnum=r=>{let o={};for(let i of r)o[i]=i;return o},t.getValidEnumValues=r=>{let o=t.objectKeys(r).filter(a=>typeof r[r[a]]!="number"),i={};for(let a of o)i[a]=r[a];return t.objectValues(i)},t.objectValues=r=>t.objectKeys(r).map(function(o){return r[o]}),t.objectKeys=typeof Object.keys=="function"?r=>Object.keys(r):r=>{let o=[];for(let i in r)Object.prototype.hasOwnProperty.call(r,i)&&o.push(i);return o},t.find=(r,o)=>{for(let i of r)if(o(i))return i},t.isInteger=typeof Number.isInteger=="function"?r=>Number.isInteger(r):r=>typeof r=="number"&&Number.isFinite(r)&&Math.floor(r)===r;function s(r,o=" | "){return r.map(i=>typeof i=="string"?`'${i}'`:i).join(o)}t.joinValues=s,t.jsonStringifyReplacer=(r,o)=>typeof o=="bigint"?o.toString():o})($||($={}));var kn;(function(t){t.mergeShapes=(e,n)=>({...e,...n})})(kn||(kn={}));var N=$.arrayToEnum(["string","nan","number","integer","float","boolean","date","bigint","symbol","function","undefined","null","array","object","unknown","promise","void","never","map","set"]),Me=t=>{switch(typeof t){case"undefined":return N.undefined;case"string":return N.string;case"number":return Number.isNaN(t)?N.nan:N.number;case"boolean":return N.boolean;case"function":return N.function;case"bigint":return N.bigint;case"symbol":return N.symbol;case"object":return Array.isArray(t)?N.array:t===null?N.null:t.then&&typeof t.then=="function"&&t.catch&&typeof t.catch=="function"?N.promise:typeof Map<"u"&&t instanceof Map?N.map:typeof Set<"u"&&t instanceof Set?N.set:typeof Date<"u"&&t instanceof Date?N.date:N.object;default:return N.unknown}};var O=$.arrayToEnum(["invalid_type","invalid_literal","custom","invalid_union","invalid_union_discriminator","invalid_enum_value","unrecognized_keys","invalid_arguments","invalid_return_type","invalid_date","invalid_string","too_small","too_big","invalid_intersection_types","not_multiple_of","not_finite"]),mr=t=>JSON.stringify(t,null,2).replace(/"([^"]+)":/g,"$1:"),Se=class t extends Error{get errors(){return this.issues}constructor(e){super(),this.issues=[],this.addIssue=s=>{this.issues=[...this.issues,s]},this.addIssues=(s=[])=>{this.issues=[...this.issues,...s]};let n=new.target.prototype;Object.setPrototypeOf?Object.setPrototypeOf(this,n):this.__proto__=n,this.name="ZodError",this.issues=e}format(e){let n=e||function(o){return o.message},s={_errors:[]},r=o=>{for(let i of o.issues)if(i.code==="invalid_union")i.unionErrors.map(r);else if(i.code==="invalid_return_type")r(i.returnTypeError);else if(i.code==="invalid_arguments")r(i.argumentsError);else if(i.path.length===0)s._errors.push(n(i));else{let a=s,c=0;for(;c<i.path.length;){let l=i.path[c];c===i.path.length-1?(a[l]=a[l]||{_errors:[]},a[l]._errors.push(n(i))):a[l]=a[l]||{_errors:[]},a=a[l],c++}}};return r(this),s}static assert(e){if(!(e instanceof t))throw new Error(`Not a ZodError: ${e}`)}toString(){return this.message}get message(){return JSON.stringify(this.issues,$.jsonStringifyReplacer,2)}get isEmpty(){return this.issues.length===0}flatten(e=n=>n.message){let n={},s=[];for(let r of this.issues)if(r.path.length>0){let o=r.path[0];n[o]=n[o]||[],n[o].push(e(r))}else s.push(e(r));return{formErrors:s,fieldErrors:n}}get formErrors(){return this.flatten()}};Se.create=t=>new Se(t);var pr=(t,e)=>{let n;switch(t.code){case O.invalid_type:t.received===N.undefined?n="Required":n=`Expected ${t.expected}, received ${t.received}`;break;case O.invalid_literal:n=`Invalid literal value, expected ${JSON.stringify(t.expected,$.jsonStringifyReplacer)}`;break;case O.unrecognized_keys:n=`Unrecognized key(s) in object: ${$.joinValues(t.keys,", ")}`;break;case O.invalid_union:n="Invalid input";break;case O.invalid_union_discriminator:n=`Invalid discriminator value. Expected ${$.joinValues(t.options)}`;break;case O.invalid_enum_value:n=`Invalid enum value. Expected ${$.joinValues(t.options)}, received '${t.received}'`;break;case O.invalid_arguments:n="Invalid function arguments";break;case O.invalid_return_type:n="Invalid function return type";break;case O.invalid_date:n="Invalid date";break;case O.invalid_string:typeof t.validation=="object"?"includes"in t.validation?(n=`Invalid input: must include "${t.validation.includes}"`,typeof t.validation.position=="number"&&(n=`${n} at one or more positions greater than or equal to ${t.validation.position}`)):"startsWith"in t.validation?n=`Invalid input: must start with "${t.validation.startsWith}"`:"endsWith"in t.validation?n=`Invalid input: must end with "${t.validation.endsWith}"`:$.assertNever(t.validation):t.validation!=="regex"?n=`Invalid ${t.validation}`:n="Invalid";break;case O.too_small:t.type==="array"?n=`Array must contain ${t.exact?"exactly":t.inclusive?"at least":"more than"} ${t.minimum} element(s)`:t.type==="string"?n=`String must contain ${t.exact?"exactly":t.inclusive?"at least":"over"} ${t.minimum} character(s)`:t.type==="number"?n=`Number must be ${t.exact?"exactly equal to ":t.inclusive?"greater than or equal to ":"greater than "}${t.minimum}`:t.type==="bigint"?n=`Number must be ${t.exact?"exactly equal to ":t.inclusive?"greater than or equal to ":"greater than "}${t.minimum}`:t.type==="date"?n=`Date must be ${t.exact?"exactly equal to ":t.inclusive?"greater than or equal to ":"greater than "}${new Date(Number(t.minimum))}`:n="Invalid input";break;case O.too_big:t.type==="array"?n=`Array must contain ${t.exact?"exactly":t.inclusive?"at most":"less than"} ${t.maximum} element(s)`:t.type==="string"?n=`String must contain ${t.exact?"exactly":t.inclusive?"at most":"under"} ${t.maximum} character(s)`:t.type==="number"?n=`Number must be ${t.exact?"exactly":t.inclusive?"less than or equal to":"less than"} ${t.maximum}`:t.type==="bigint"?n=`BigInt must be ${t.exact?"exactly":t.inclusive?"less than or equal to":"less than"} ${t.maximum}`:t.type==="date"?n=`Date must be ${t.exact?"exactly":t.inclusive?"smaller than or equal to":"smaller than"} ${new Date(Number(t.maximum))}`:n="Invalid input";break;case O.custom:n="Invalid input";break;case O.invalid_intersection_types:n="Intersection results could not be merged";break;case O.not_multiple_of:n=`Number must be a multiple of ${t.multipleOf}`;break;case O.not_finite:n="Number must be finite";break;default:n=e.defaultError,$.assertNever(t)}return{message:n}},Be=pr;var ss=Be;function hr(t){ss=t}function _t(){return ss}var Pt=t=>{let{data:e,path:n,errorMaps:s,issueData:r}=t,o=[...n,...r.path||[]],i={...r,path:o};if(r.message!==void 0)return{...r,path:o,message:r.message};let a="",c=s.filter(l=>!!l).slice().reverse();for(let l of c)a=l(i,{data:e,defaultError:a}).message;return{...r,path:o,message:a}},gr=[];function D(t,e){let n=_t(),s=Pt({issueData:e,data:t.data,path:t.path,errorMaps:[t.common.contextualErrorMap,t.schemaErrorMap,n,n===Be?void 0:Be].filter(r=>!!r)});t.common.issues.push(s)}var ye=class t{constructor(){this.value="valid"}dirty(){this.value==="valid"&&(this.value="dirty")}abort(){this.value!=="aborted"&&(this.value="aborted")}static mergeArray(e,n){let s=[];for(let r of n){if(r.status==="aborted")return M;r.status==="dirty"&&e.dirty(),s.push(r.value)}return{status:e.value,value:s}}static async mergeObjectAsync(e,n){let s=[];for(let r of n){let o=await r.key,i=await r.value;s.push({key:o,value:i})}return t.mergeObjectSync(e,s)}static mergeObjectSync(e,n){let s={};for(let r of n){let{key:o,value:i}=r;if(o.status==="aborted"||i.status==="aborted")return M;o.status==="dirty"&&e.dirty(),i.status==="dirty"&&e.dirty(),o.value!=="__proto__"&&(typeof i.value<"u"||r.alwaysSet)&&(s[o.value]=i.value)}return{status:e.value,value:s}}},M=Object.freeze({status:"aborted"}),et=t=>({status:"dirty",value:t}),be=t=>({status:"valid",value:t}),Xt=t=>t.status==="aborted",Yt=t=>t.status==="dirty",$e=t=>t.status==="valid",Et=t=>typeof Promise<"u"&&t instanceof Promise;var A;(function(t){t.errToObj=e=>typeof e=="string"?{message:e}:e||{},t.toString=e=>typeof e=="string"?e:e?.message})(A||(A={}));var Te=class{constructor(e,n,s,r){this._cachedPath=[],this.parent=e,this.data=n,this._path=s,this._key=r}get path(){return this._cachedPath.length||(Array.isArray(this._key)?this._cachedPath.push(...this._path,...this._key):this._cachedPath.push(...this._path,this._key)),this._cachedPath}},rs=(t,e)=>{if($e(e))return{success:!0,data:e.value};if(!t.common.issues.length)throw new Error("Validation failed but no issues detected.");return{success:!1,get error(){if(this._error)return this._error;let n=new Se(t.common.issues);return this._error=n,this._error}}};function B(t){if(!t)return{};let{errorMap:e,invalid_type_error:n,required_error:s,description:r}=t;if(e&&(n||s))throw new Error(`Can't use "invalid_type_error" or "required_error" in conjunction with custom error map.`);return e?{errorMap:e,description:r}:{errorMap:(i,a)=>{let{message:c}=t;return i.code==="invalid_enum_value"?{message:c??a.defaultError}:typeof a.data>"u"?{message:c??s??a.defaultError}:i.code!=="invalid_type"?{message:a.defaultError}:{message:c??n??a.defaultError}},description:r}}var F=class{get description(){return this._def.description}_getType(e){return Me(e.data)}_getOrReturnCtx(e,n){return n||{common:e.parent.common,data:e.data,parsedType:Me(e.data),schemaErrorMap:this._def.errorMap,path:e.path,parent:e.parent}}_processInputParams(e){return{status:new ye,ctx:{common:e.parent.common,data:e.data,parsedType:Me(e.data),schemaErrorMap:this._def.errorMap,path:e.path,parent:e.parent}}}_parseSync(e){let n=this._parse(e);if(Et(n))throw new Error("Synchronous parse encountered promise.");return n}_parseAsync(e){let n=this._parse(e);return Promise.resolve(n)}parse(e,n){let s=this.safeParse(e,n);if(s.success)return s.data;throw s.error}safeParse(e,n){let s={common:{issues:[],async:n?.async??!1,contextualErrorMap:n?.errorMap},path:n?.path||[],schemaErrorMap:this._def.errorMap,parent:null,data:e,parsedType:Me(e)},r=this._parseSync({data:e,path:s.path,parent:s});return rs(s,r)}"~validate"(e){let n={common:{issues:[],async:!!this["~standard"].async},path:[],schemaErrorMap:this._def.errorMap,parent:null,data:e,parsedType:Me(e)};if(!this["~standard"].async)try{let s=this._parseSync({data:e,path:[],parent:n});return $e(s)?{value:s.value}:{issues:n.common.issues}}catch(s){s?.message?.toLowerCase()?.includes("encountered")&&(this["~standard"].async=!0),n.common={issues:[],async:!0}}return this._parseAsync({data:e,path:[],parent:n}).then(s=>$e(s)?{value:s.value}:{issues:n.common.issues})}async parseAsync(e,n){let s=await this.safeParseAsync(e,n);if(s.success)return s.data;throw s.error}async safeParseAsync(e,n){let s={common:{issues:[],contextualErrorMap:n?.errorMap,async:!0},path:n?.path||[],schemaErrorMap:this._def.errorMap,parent:null,data:e,parsedType:Me(e)},r=this._parse({data:e,path:s.path,parent:s}),o=await(Et(r)?r:Promise.resolve(r));return rs(s,o)}refine(e,n){let s=r=>typeof n=="string"||typeof n>"u"?{message:n}:typeof n=="function"?n(r):n;return this._refinement((r,o)=>{let i=e(r),a=()=>o.addIssue({code:O.custom,...s(r)});return typeof Promise<"u"&&i instanceof Promise?i.then(c=>c?!0:(a(),!1)):i?!0:(a(),!1)})}refinement(e,n){return this._refinement((s,r)=>e(s)?!0:(r.addIssue(typeof n=="function"?n(s,r):n),!1))}_refinement(e){return new De({schema:this,typeName:I.ZodEffects,effect:{type:"refinement",refinement:e}})}superRefine(e){return this._refinement(e)}constructor(e){this.spa=this.safeParseAsync,this._def=e,this.parse=this.parse.bind(this),this.safeParse=this.safeParse.bind(this),this.parseAsync=this.parseAsync.bind(this),this.safeParseAsync=this.safeParseAsync.bind(this),this.spa=this.spa.bind(this),this.refine=this.refine.bind(this),this.refinement=this.refinement.bind(this),this.superRefine=this.superRefine.bind(this),this.optional=this.optional.bind(this),this.nullable=this.nullable.bind(this),this.nullish=this.nullish.bind(this),this.array=this.array.bind(this),this.promise=this.promise.bind(this),this.or=this.or.bind(this),this.and=this.and.bind(this),this.transform=this.transform.bind(this),this.brand=this.brand.bind(this),this.default=this.default.bind(this),this.catch=this.catch.bind(this),this.describe=this.describe.bind(this),this.pipe=this.pipe.bind(this),this.readonly=this.readonly.bind(this),this.isNullable=this.isNullable.bind(this),this.isOptional=this.isOptional.bind(this),this["~standard"]={version:1,vendor:"zod",validate:n=>this["~validate"](n)}}optional(){return Oe.create(this,this._def)}nullable(){return Le.create(this,this._def)}nullish(){return this.nullable().optional()}array(){return He.create(this)}promise(){return Je.create(this,this._def)}or(e){return at.create([this,e],this._def)}and(e){return ct.create(this,e,this._def)}transform(e){return new De({...B(this._def),schema:this,typeName:I.ZodEffects,effect:{type:"transform",transform:e}})}default(e){let n=typeof e=="function"?e:()=>e;return new mt({...B(this._def),innerType:this,defaultValue:n,typeName:I.ZodDefault})}brand(){return new Ut({typeName:I.ZodBranded,type:this,...B(this._def)})}catch(e){let n=typeof e=="function"?e:()=>e;return new pt({...B(this._def),innerType:this,catchValue:n,typeName:I.ZodCatch})}describe(e){let n=this.constructor;return new n({...this._def,description:e})}pipe(e){return Bt.create(this,e)}readonly(){return ht.create(this)}isOptional(){return this.safeParse(void 0).success}isNullable(){return this.safeParse(null).success}},yr=/^c[^\s-]{8,}$/i,wr=/^[0-9a-z]+$/,br=/^[0-9A-HJKMNP-TV-Z]{26}$/i,kr=/^[0-9a-fA-F]{8}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{12}$/i,vr=/^[a-z0-9_-]{21}$/i,_r=/^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]*$/,Er=/^[-+]?P(?!$)(?:(?:[-+]?\d+Y)|(?:[-+]?\d+[.,]\d+Y$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:(?:[-+]?\d+W)|(?:[-+]?\d+[.,]\d+W$))?(?:(?:[-+]?\d+D)|(?:[-+]?\d+[.,]\d+D$))?(?:T(?=[\d+-])(?:(?:[-+]?\d+H)|(?:[-+]?\d+[.,]\d+H$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:[-+]?\d+(?:[.,]\d+)?S)?)??$/,Sr=/^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-\.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9\-]*\.)+[A-Z]{2,}$/i,xr="^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$",vn,Rr=/^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/,Or=/^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/(3[0-2]|[12]?[0-9])$/,Tr=/^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/,Dr=/^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/,Nr=/^([0-9a-zA-Z+/]{4})*(([0-9a-zA-Z+/]{2}==)|([0-9a-zA-Z+/]{3}=))?$/,Ar=/^([0-9a-zA-Z-_]{4})*(([0-9a-zA-Z-_]{2}(==)?)|([0-9a-zA-Z-_]{3}(=)?))?$/,is="((\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-((0[13578]|1[02])-(0[1-9]|[12]\\d|3[01])|(0[469]|11)-(0[1-9]|[12]\\d|30)|(02)-(0[1-9]|1\\d|2[0-8])))",Cr=new RegExp(`^${is}$`);function as(t){let e="[0-5]\\d";t.precision?e=`${e}\\.\\d{${t.precision}}`:t.precision==null&&(e=`${e}(\\.\\d+)?`);let n=t.precision?"+":"?";return`([01]\\d|2[0-3]):[0-5]\\d(:${e})${n}`}function jr(t){return new RegExp(`^${as(t)}$`)}function cs(t){let e=`${is}T${as(t)}`,n=[];return n.push(t.local?"Z?":"Z"),t.offset&&n.push("([+-]\\d{2}:?\\d{2})"),e=`${e}(${n.join("|")})`,new RegExp(`^${e}$`)}function Mr(t,e){return!!((e==="v4"||!e)&&Rr.test(t)||(e==="v6"||!e)&&Tr.test(t))}function Ir(t,e){if(!_r.test(t))return!1;try{let[n]=t.split(".");if(!n)return!1;let s=n.replace(/-/g,"+").replace(/_/g,"/").padEnd(n.length+(4-n.length%4)%4,"="),r=JSON.parse(atob(s));return!(typeof r!="object"||r===null||"typ"in r&&r?.typ!=="JWT"||!r.alg||e&&r.alg!==e)}catch{return!1}}function Lr(t,e){return!!((e==="v4"||!e)&&Or.test(t)||(e==="v6"||!e)&&Dr.test(t))}var Ke=class t extends F{_parse(e){if(this._def.coerce&&(e.data=String(e.data)),this._getType(e)!==N.string){let o=this._getOrReturnCtx(e);return D(o,{code:O.invalid_type,expected:N.string,received:o.parsedType}),M}let s=new ye,r;for(let o of this._def.checks)if(o.kind==="min")e.data.length<o.value&&(r=this._getOrReturnCtx(e,r),D(r,{code:O.too_small,minimum:o.value,type:"string",inclusive:!0,exact:!1,message:o.message}),s.dirty());else if(o.kind==="max")e.data.length>o.value&&(r=this._getOrReturnCtx(e,r),D(r,{code:O.too_big,maximum:o.value,type:"string",inclusive:!0,exact:!1,message:o.message}),s.dirty());else if(o.kind==="length"){let i=e.data.length>o.value,a=e.data.length<o.value;(i||a)&&(r=this._getOrReturnCtx(e,r),i?D(r,{code:O.too_big,maximum:o.value,type:"string",inclusive:!0,exact:!0,message:o.message}):a&&D(r,{code:O.too_small,minimum:o.value,type:"string",inclusive:!0,exact:!0,message:o.message}),s.dirty())}else if(o.kind==="email")Sr.test(e.data)||(r=this._getOrReturnCtx(e,r),D(r,{validation:"email",code:O.invalid_string,message:o.message}),s.dirty());else if(o.kind==="emoji")vn||(vn=new RegExp(xr,"u")),vn.test(e.data)||(r=this._getOrReturnCtx(e,r),D(r,{validation:"emoji",code:O.invalid_string,message:o.message}),s.dirty());else if(o.kind==="uuid")kr.test(e.data)||(r=this._getOrReturnCtx(e,r),D(r,{validation:"uuid",code:O.invalid_string,message:o.message}),s.dirty());else if(o.kind==="nanoid")vr.test(e.data)||(r=this._getOrReturnCtx(e,r),D(r,{validation:"nanoid",code:O.invalid_string,message:o.message}),s.dirty());else if(o.kind==="cuid")yr.test(e.data)||(r=this._getOrReturnCtx(e,r),D(r,{validation:"cuid",code:O.invalid_string,message:o.message}),s.dirty());else if(o.kind==="cuid2")wr.test(e.data)||(r=this._getOrReturnCtx(e,r),D(r,{validation:"cuid2",code:O.invalid_string,message:o.message}),s.dirty());else if(o.kind==="ulid")br.test(e.data)||(r=this._getOrReturnCtx(e,r),D(r,{validation:"ulid",code:O.invalid_string,message:o.message}),s.dirty());else if(o.kind==="url")try{new URL(e.data)}catch{r=this._getOrReturnCtx(e,r),D(r,{validation:"url",code:O.invalid_string,message:o.message}),s.dirty()}else o.kind==="regex"?(o.regex.lastIndex=0,o.regex.test(e.data)||(r=this._getOrReturnCtx(e,r),D(r,{validation:"regex",code:O.invalid_string,message:o.message}),s.dirty())):o.kind==="trim"?e.data=e.data.trim():o.kind==="includes"?e.data.includes(o.value,o.position)||(r=this._getOrReturnCtx(e,r),D(r,{code:O.invalid_string,validation:{includes:o.value,position:o.position},message:o.message}),s.dirty()):o.kind==="toLowerCase"?e.data=e.data.toLowerCase():o.kind==="toUpperCase"?e.data=e.data.toUpperCase():o.kind==="startsWith"?e.data.startsWith(o.value)||(r=this._getOrReturnCtx(e,r),D(r,{code:O.invalid_string,validation:{startsWith:o.value},message:o.message}),s.dirty()):o.kind==="endsWith"?e.data.endsWith(o.value)||(r=this._getOrReturnCtx(e,r),D(r,{code:O.invalid_string,validation:{endsWith:o.value},message:o.message}),s.dirty()):o.kind==="datetime"?cs(o).test(e.data)||(r=this._getOrReturnCtx(e,r),D(r,{code:O.invalid_string,validation:"datetime",message:o.message}),s.dirty()):o.kind==="date"?Cr.test(e.data)||(r=this._getOrReturnCtx(e,r),D(r,{code:O.invalid_string,validation:"date",message:o.message}),s.dirty()):o.kind==="time"?jr(o).test(e.data)||(r=this._getOrReturnCtx(e,r),D(r,{code:O.invalid_string,validation:"time",message:o.message}),s.dirty()):o.kind==="duration"?Er.test(e.data)||(r=this._getOrReturnCtx(e,r),D(r,{validation:"duration",code:O.invalid_string,message:o.message}),s.dirty()):o.kind==="ip"?Mr(e.data,o.version)||(r=this._getOrReturnCtx(e,r),D(r,{validation:"ip",code:O.invalid_string,message:o.message}),s.dirty()):o.kind==="jwt"?Ir(e.data,o.alg)||(r=this._getOrReturnCtx(e,r),D(r,{validation:"jwt",code:O.invalid_string,message:o.message}),s.dirty()):o.kind==="cidr"?Lr(e.data,o.version)||(r=this._getOrReturnCtx(e,r),D(r,{validation:"cidr",code:O.invalid_string,message:o.message}),s.dirty()):o.kind==="base64"?Nr.test(e.data)||(r=this._getOrReturnCtx(e,r),D(r,{validation:"base64",code:O.invalid_string,message:o.message}),s.dirty()):o.kind==="base64url"?Ar.test(e.data)||(r=this._getOrReturnCtx(e,r),D(r,{validation:"base64url",code:O.invalid_string,message:o.message}),s.dirty()):$.assertNever(o);return{status:s.value,value:e.data}}_regex(e,n,s){return this.refinement(r=>e.test(r),{validation:n,code:O.invalid_string,...A.errToObj(s)})}_addCheck(e){return new t({...this._def,checks:[...this._def.checks,e]})}email(e){return this._addCheck({kind:"email",...A.errToObj(e)})}url(e){return this._addCheck({kind:"url",...A.errToObj(e)})}emoji(e){return this._addCheck({kind:"emoji",...A.errToObj(e)})}uuid(e){return this._addCheck({kind:"uuid",...A.errToObj(e)})}nanoid(e){return this._addCheck({kind:"nanoid",...A.errToObj(e)})}cuid(e){return this._addCheck({kind:"cuid",...A.errToObj(e)})}cuid2(e){return this._addCheck({kind:"cuid2",...A.errToObj(e)})}ulid(e){return this._addCheck({kind:"ulid",...A.errToObj(e)})}base64(e){return this._addCheck({kind:"base64",...A.errToObj(e)})}base64url(e){return this._addCheck({kind:"base64url",...A.errToObj(e)})}jwt(e){return this._addCheck({kind:"jwt",...A.errToObj(e)})}ip(e){return this._addCheck({kind:"ip",...A.errToObj(e)})}cidr(e){return this._addCheck({kind:"cidr",...A.errToObj(e)})}datetime(e){return typeof e=="string"?this._addCheck({kind:"datetime",precision:null,offset:!1,local:!1,message:e}):this._addCheck({kind:"datetime",precision:typeof e?.precision>"u"?null:e?.precision,offset:e?.offset??!1,local:e?.local??!1,...A.errToObj(e?.message)})}date(e){return this._addCheck({kind:"date",message:e})}time(e){return typeof e=="string"?this._addCheck({kind:"time",precision:null,message:e}):this._addCheck({kind:"time",precision:typeof e?.precision>"u"?null:e?.precision,...A.errToObj(e?.message)})}duration(e){return this._addCheck({kind:"duration",...A.errToObj(e)})}regex(e,n){return this._addCheck({kind:"regex",regex:e,...A.errToObj(n)})}includes(e,n){return this._addCheck({kind:"includes",value:e,position:n?.position,...A.errToObj(n?.message)})}startsWith(e,n){return this._addCheck({kind:"startsWith",value:e,...A.errToObj(n)})}endsWith(e,n){return this._addCheck({kind:"endsWith",value:e,...A.errToObj(n)})}min(e,n){return this._addCheck({kind:"min",value:e,...A.errToObj(n)})}max(e,n){return this._addCheck({kind:"max",value:e,...A.errToObj(n)})}length(e,n){return this._addCheck({kind:"length",value:e,...A.errToObj(n)})}nonempty(e){return this.min(1,A.errToObj(e))}trim(){return new t({...this._def,checks:[...this._def.checks,{kind:"trim"}]})}toLowerCase(){return new t({...this._def,checks:[...this._def.checks,{kind:"toLowerCase"}]})}toUpperCase(){return new t({...this._def,checks:[...this._def.checks,{kind:"toUpperCase"}]})}get isDatetime(){return!!this._def.checks.find(e=>e.kind==="datetime")}get isDate(){return!!this._def.checks.find(e=>e.kind==="date")}get isTime(){return!!this._def.checks.find(e=>e.kind==="time")}get isDuration(){return!!this._def.checks.find(e=>e.kind==="duration")}get isEmail(){return!!this._def.checks.find(e=>e.kind==="email")}get isURL(){return!!this._def.checks.find(e=>e.kind==="url")}get isEmoji(){return!!this._def.checks.find(e=>e.kind==="emoji")}get isUUID(){return!!this._def.checks.find(e=>e.kind==="uuid")}get isNANOID(){return!!this._def.checks.find(e=>e.kind==="nanoid")}get isCUID(){return!!this._def.checks.find(e=>e.kind==="cuid")}get isCUID2(){return!!this._def.checks.find(e=>e.kind==="cuid2")}get isULID(){return!!this._def.checks.find(e=>e.kind==="ulid")}get isIP(){return!!this._def.checks.find(e=>e.kind==="ip")}get isCIDR(){return!!this._def.checks.find(e=>e.kind==="cidr")}get isBase64(){return!!this._def.checks.find(e=>e.kind==="base64")}get isBase64url(){return!!this._def.checks.find(e=>e.kind==="base64url")}get minLength(){let e=null;for(let n of this._def.checks)n.kind==="min"&&(e===null||n.value>e)&&(e=n.value);return e}get maxLength(){let e=null;for(let n of this._def.checks)n.kind==="max"&&(e===null||n.value<e)&&(e=n.value);return e}};Ke.create=t=>new Ke({checks:[],typeName:I.ZodString,coerce:t?.coerce??!1,...B(t)});function Pr(t,e){let n=(t.toString().split(".")[1]||"").length,s=(e.toString().split(".")[1]||"").length,r=n>s?n:s,o=Number.parseInt(t.toFixed(r).replace(".","")),i=Number.parseInt(e.toFixed(r).replace(".",""));return o%i/10**r}var tt=class t extends F{constructor(){super(...arguments),this.min=this.gte,this.max=this.lte,this.step=this.multipleOf}_parse(e){if(this._def.coerce&&(e.data=Number(e.data)),this._getType(e)!==N.number){let o=this._getOrReturnCtx(e);return D(o,{code:O.invalid_type,expected:N.number,received:o.parsedType}),M}let s,r=new ye;for(let o of this._def.checks)o.kind==="int"?$.isInteger(e.data)||(s=this._getOrReturnCtx(e,s),D(s,{code:O.invalid_type,expected:"integer",received:"float",message:o.message}),r.dirty()):o.kind==="min"?(o.inclusive?e.data<o.value:e.data<=o.value)&&(s=this._getOrReturnCtx(e,s),D(s,{code:O.too_small,minimum:o.value,type:"number",inclusive:o.inclusive,exact:!1,message:o.message}),r.dirty()):o.kind==="max"?(o.inclusive?e.data>o.value:e.data>=o.value)&&(s=this._getOrReturnCtx(e,s),D(s,{code:O.too_big,maximum:o.value,type:"number",inclusive:o.inclusive,exact:!1,message:o.message}),r.dirty()):o.kind==="multipleOf"?Pr(e.data,o.value)!==0&&(s=this._getOrReturnCtx(e,s),D(s,{code:O.not_multiple_of,multipleOf:o.value,message:o.message}),r.dirty()):o.kind==="finite"?Number.isFinite(e.data)||(s=this._getOrReturnCtx(e,s),D(s,{code:O.not_finite,message:o.message}),r.dirty()):$.assertNever(o);return{status:r.value,value:e.data}}gte(e,n){return this.setLimit("min",e,!0,A.toString(n))}gt(e,n){return this.setLimit("min",e,!1,A.toString(n))}lte(e,n){return this.setLimit("max",e,!0,A.toString(n))}lt(e,n){return this.setLimit("max",e,!1,A.toString(n))}setLimit(e,n,s,r){return new t({...this._def,checks:[...this._def.checks,{kind:e,value:n,inclusive:s,message:A.toString(r)}]})}_addCheck(e){return new t({...this._def,checks:[...this._def.checks,e]})}int(e){return this._addCheck({kind:"int",message:A.toString(e)})}positive(e){return this._addCheck({kind:"min",value:0,inclusive:!1,message:A.toString(e)})}negative(e){return this._addCheck({kind:"max",value:0,inclusive:!1,message:A.toString(e)})}nonpositive(e){return this._addCheck({kind:"max",value:0,inclusive:!0,message:A.toString(e)})}nonnegative(e){return this._addCheck({kind:"min",value:0,inclusive:!0,message:A.toString(e)})}multipleOf(e,n){return this._addCheck({kind:"multipleOf",value:e,message:A.toString(n)})}finite(e){return this._addCheck({kind:"finite",message:A.toString(e)})}safe(e){return this._addCheck({kind:"min",inclusive:!0,value:Number.MIN_SAFE_INTEGER,message:A.toString(e)})._addCheck({kind:"max",inclusive:!0,value:Number.MAX_SAFE_INTEGER,message:A.toString(e)})}get minValue(){let e=null;for(let n of this._def.checks)n.kind==="min"&&(e===null||n.value>e)&&(e=n.value);return e}get maxValue(){let e=null;for(let n of this._def.checks)n.kind==="max"&&(e===null||n.value<e)&&(e=n.value);return e}get isInt(){return!!this._def.checks.find(e=>e.kind==="int"||e.kind==="multipleOf"&&$.isInteger(e.value))}get isFinite(){let e=null,n=null;for(let s of this._def.checks){if(s.kind==="finite"||s.kind==="int"||s.kind==="multipleOf")return!0;s.kind==="min"?(n===null||s.value>n)&&(n=s.value):s.kind==="max"&&(e===null||s.value<e)&&(e=s.value)}return Number.isFinite(n)&&Number.isFinite(e)}};tt.create=t=>new tt({checks:[],typeName:I.ZodNumber,coerce:t?.coerce||!1,...B(t)});var nt=class t extends F{constructor(){super(...arguments),this.min=this.gte,this.max=this.lte}_parse(e){if(this._def.coerce)try{e.data=BigInt(e.data)}catch{return this._getInvalidInput(e)}if(this._getType(e)!==N.bigint)return this._getInvalidInput(e);let s,r=new ye;for(let o of this._def.checks)o.kind==="min"?(o.inclusive?e.data<o.value:e.data<=o.value)&&(s=this._getOrReturnCtx(e,s),D(s,{code:O.too_small,type:"bigint",minimum:o.value,inclusive:o.inclusive,message:o.message}),r.dirty()):o.kind==="max"?(o.inclusive?e.data>o.value:e.data>=o.value)&&(s=this._getOrReturnCtx(e,s),D(s,{code:O.too_big,type:"bigint",maximum:o.value,inclusive:o.inclusive,message:o.message}),r.dirty()):o.kind==="multipleOf"?e.data%o.value!==BigInt(0)&&(s=this._getOrReturnCtx(e,s),D(s,{code:O.not_multiple_of,multipleOf:o.value,message:o.message}),r.dirty()):$.assertNever(o);return{status:r.value,value:e.data}}_getInvalidInput(e){let n=this._getOrReturnCtx(e);return D(n,{code:O.invalid_type,expected:N.bigint,received:n.parsedType}),M}gte(e,n){return this.setLimit("min",e,!0,A.toString(n))}gt(e,n){return this.setLimit("min",e,!1,A.toString(n))}lte(e,n){return this.setLimit("max",e,!0,A.toString(n))}lt(e,n){return this.setLimit("max",e,!1,A.toString(n))}setLimit(e,n,s,r){return new t({...this._def,checks:[...this._def.checks,{kind:e,value:n,inclusive:s,message:A.toString(r)}]})}_addCheck(e){return new t({...this._def,checks:[...this._def.checks,e]})}positive(e){return this._addCheck({kind:"min",value:BigInt(0),inclusive:!1,message:A.toString(e)})}negative(e){return this._addCheck({kind:"max",value:BigInt(0),inclusive:!1,message:A.toString(e)})}nonpositive(e){return this._addCheck({kind:"max",value:BigInt(0),inclusive:!0,message:A.toString(e)})}nonnegative(e){return this._addCheck({kind:"min",value:BigInt(0),inclusive:!0,message:A.toString(e)})}multipleOf(e,n){return this._addCheck({kind:"multipleOf",value:e,message:A.toString(n)})}get minValue(){let e=null;for(let n of this._def.checks)n.kind==="min"&&(e===null||n.value>e)&&(e=n.value);return e}get maxValue(){let e=null;for(let n of this._def.checks)n.kind==="max"&&(e===null||n.value<e)&&(e=n.value);return e}};nt.create=t=>new nt({checks:[],typeName:I.ZodBigInt,coerce:t?.coerce??!1,...B(t)});var st=class extends F{_parse(e){if(this._def.coerce&&(e.data=!!e.data),this._getType(e)!==N.boolean){let s=this._getOrReturnCtx(e);return D(s,{code:O.invalid_type,expected:N.boolean,received:s.parsedType}),M}return be(e.data)}};st.create=t=>new st({typeName:I.ZodBoolean,coerce:t?.coerce||!1,...B(t)});var rt=class t extends F{_parse(e){if(this._def.coerce&&(e.data=new Date(e.data)),this._getType(e)!==N.date){let o=this._getOrReturnCtx(e);return D(o,{code:O.invalid_type,expected:N.date,received:o.parsedType}),M}if(Number.isNaN(e.data.getTime())){let o=this._getOrReturnCtx(e);return D(o,{code:O.invalid_date}),M}let s=new ye,r;for(let o of this._def.checks)o.kind==="min"?e.data.getTime()<o.value&&(r=this._getOrReturnCtx(e,r),D(r,{code:O.too_small,message:o.message,inclusive:!0,exact:!1,minimum:o.value,type:"date"}),s.dirty()):o.kind==="max"?e.data.getTime()>o.value&&(r=this._getOrReturnCtx(e,r),D(r,{code:O.too_big,message:o.message,inclusive:!0,exact:!1,maximum:o.value,type:"date"}),s.dirty()):$.assertNever(o);return{status:s.value,value:new Date(e.data.getTime())}}_addCheck(e){return new t({...this._def,checks:[...this._def.checks,e]})}min(e,n){return this._addCheck({kind:"min",value:e.getTime(),message:A.toString(n)})}max(e,n){return this._addCheck({kind:"max",value:e.getTime(),message:A.toString(n)})}get minDate(){let e=null;for(let n of this._def.checks)n.kind==="min"&&(e===null||n.value>e)&&(e=n.value);return e!=null?new Date(e):null}get maxDate(){let e=null;for(let n of this._def.checks)n.kind==="max"&&(e===null||n.value<e)&&(e=n.value);return e!=null?new Date(e):null}};rt.create=t=>new rt({checks:[],coerce:t?.coerce||!1,typeName:I.ZodDate,...B(t)});var xt=class extends F{_parse(e){if(this._getType(e)!==N.symbol){let s=this._getOrReturnCtx(e);return D(s,{code:O.invalid_type,expected:N.symbol,received:s.parsedType}),M}return be(e.data)}};xt.create=t=>new xt({typeName:I.ZodSymbol,...B(t)});var ot=class extends F{_parse(e){if(this._getType(e)!==N.undefined){let s=this._getOrReturnCtx(e);return D(s,{code:O.invalid_type,expected:N.undefined,received:s.parsedType}),M}return be(e.data)}};ot.create=t=>new ot({typeName:I.ZodUndefined,...B(t)});var it=class extends F{_parse(e){if(this._getType(e)!==N.null){let s=this._getOrReturnCtx(e);return D(s,{code:O.invalid_type,expected:N.null,received:s.parsedType}),M}return be(e.data)}};it.create=t=>new it({typeName:I.ZodNull,...B(t)});var Ze=class extends F{constructor(){super(...arguments),this._any=!0}_parse(e){return be(e.data)}};Ze.create=t=>new Ze({typeName:I.ZodAny,...B(t)});var We=class extends F{constructor(){super(...arguments),this._unknown=!0}_parse(e){return be(e.data)}};We.create=t=>new We({typeName:I.ZodUnknown,...B(t)});var Ne=class extends F{_parse(e){let n=this._getOrReturnCtx(e);return D(n,{code:O.invalid_type,expected:N.never,received:n.parsedType}),M}};Ne.create=t=>new Ne({typeName:I.ZodNever,...B(t)});var Rt=class extends F{_parse(e){if(this._getType(e)!==N.undefined){let s=this._getOrReturnCtx(e);return D(s,{code:O.invalid_type,expected:N.void,received:s.parsedType}),M}return be(e.data)}};Rt.create=t=>new Rt({typeName:I.ZodVoid,...B(t)});var He=class t extends F{_parse(e){let{ctx:n,status:s}=this._processInputParams(e),r=this._def;if(n.parsedType!==N.array)return D(n,{code:O.invalid_type,expected:N.array,received:n.parsedType}),M;if(r.exactLength!==null){let i=n.data.length>r.exactLength.value,a=n.data.length<r.exactLength.value;(i||a)&&(D(n,{code:i?O.too_big:O.too_small,minimum:a?r.exactLength.value:void 0,maximum:i?r.exactLength.value:void 0,type:"array",inclusive:!0,exact:!0,message:r.exactLength.message}),s.dirty())}if(r.minLength!==null&&n.data.length<r.minLength.value&&(D(n,{code:O.too_small,minimum:r.minLength.value,type:"array",inclusive:!0,exact:!1,message:r.minLength.message}),s.dirty()),r.maxLength!==null&&n.data.length>r.maxLength.value&&(D(n,{code:O.too_big,maximum:r.maxLength.value,type:"array",inclusive:!0,exact:!1,message:r.maxLength.message}),s.dirty()),n.common.async)return Promise.all([...n.data].map((i,a)=>r.type._parseAsync(new Te(n,i,n.path,a)))).then(i=>ye.mergeArray(s,i));let o=[...n.data].map((i,a)=>r.type._parseSync(new Te(n,i,n.path,a)));return ye.mergeArray(s,o)}get element(){return this._def.type}min(e,n){return new t({...this._def,minLength:{value:e,message:A.toString(n)}})}max(e,n){return new t({...this._def,maxLength:{value:e,message:A.toString(n)}})}length(e,n){return new t({...this._def,exactLength:{value:e,message:A.toString(n)}})}nonempty(e){return this.min(1,e)}};He.create=(t,e)=>new He({type:t,minLength:null,maxLength:null,exactLength:null,typeName:I.ZodArray,...B(e)});function St(t){if(t instanceof xe){let e={};for(let n in t.shape){let s=t.shape[n];e[n]=Oe.create(St(s))}return new xe({...t._def,shape:()=>e})}else return t instanceof He?new He({...t._def,type:St(t.element)}):t instanceof Oe?Oe.create(St(t.unwrap())):t instanceof Le?Le.create(St(t.unwrap())):t instanceof Ie?Ie.create(t.items.map(e=>St(e))):t}var xe=class t extends F{constructor(){super(...arguments),this._cached=null,this.nonstrict=this.passthrough,this.augment=this.extend}_getCached(){if(this._cached!==null)return this._cached;let e=this._def.shape(),n=$.objectKeys(e);return this._cached={shape:e,keys:n},this._cached}_parse(e){if(this._getType(e)!==N.object){let l=this._getOrReturnCtx(e);return D(l,{code:O.invalid_type,expected:N.object,received:l.parsedType}),M}let{status:s,ctx:r}=this._processInputParams(e),{shape:o,keys:i}=this._getCached(),a=[];if(!(this._def.catchall instanceof Ne&&this._def.unknownKeys==="strip"))for(let l in r.data)i.includes(l)||a.push(l);let c=[];for(let l of i){let y=o[l],u=r.data[l];c.push({key:{status:"valid",value:l},value:y._parse(new Te(r,u,r.path,l)),alwaysSet:l in r.data})}if(this._def.catchall instanceof Ne){let l=this._def.unknownKeys;if(l==="passthrough")for(let y of a)c.push({key:{status:"valid",value:y},value:{status:"valid",value:r.data[y]}});else if(l==="strict")a.length>0&&(D(r,{code:O.unrecognized_keys,keys:a}),s.dirty());else if(l!=="strip")throw new Error("Internal ZodObject error: invalid unknownKeys value.")}else{let l=this._def.catchall;for(let y of a){let u=r.data[y];c.push({key:{status:"valid",value:y},value:l._parse(new Te(r,u,r.path,y)),alwaysSet:y in r.data})}}return r.common.async?Promise.resolve().then(async()=>{let l=[];for(let y of c){let u=await y.key,h=await y.value;l.push({key:u,value:h,alwaysSet:y.alwaysSet})}return l}).then(l=>ye.mergeObjectSync(s,l)):ye.mergeObjectSync(s,c)}get shape(){return this._def.shape()}strict(e){return A.errToObj,new t({...this._def,unknownKeys:"strict",...e!==void 0?{errorMap:(n,s)=>{let r=this._def.errorMap?.(n,s).message??s.defaultError;return n.code==="unrecognized_keys"?{message:A.errToObj(e).message??r}:{message:r}}}:{}})}strip(){return new t({...this._def,unknownKeys:"strip"})}passthrough(){return new t({...this._def,unknownKeys:"passthrough"})}extend(e){return new t({...this._def,shape:()=>({...this._def.shape(),...e})})}merge(e){return new t({unknownKeys:e._def.unknownKeys,catchall:e._def.catchall,shape:()=>({...this._def.shape(),...e._def.shape()}),typeName:I.ZodObject})}setKey(e,n){return this.augment({[e]:n})}catchall(e){return new t({...this._def,catchall:e})}pick(e){let n={};for(let s of $.objectKeys(e))e[s]&&this.shape[s]&&(n[s]=this.shape[s]);return new t({...this._def,shape:()=>n})}omit(e){let n={};for(let s of $.objectKeys(this.shape))e[s]||(n[s]=this.shape[s]);return new t({...this._def,shape:()=>n})}deepPartial(){return St(this)}partial(e){let n={};for(let s of $.objectKeys(this.shape)){let r=this.shape[s];e&&!e[s]?n[s]=r:n[s]=r.optional()}return new t({...this._def,shape:()=>n})}required(e){let n={};for(let s of $.objectKeys(this.shape))if(e&&!e[s])n[s]=this.shape[s];else{let o=this.shape[s];for(;o instanceof Oe;)o=o._def.innerType;n[s]=o}return new t({...this._def,shape:()=>n})}keyof(){return ds($.objectKeys(this.shape))}};xe.create=(t,e)=>new xe({shape:()=>t,unknownKeys:"strip",catchall:Ne.create(),typeName:I.ZodObject,...B(e)});xe.strictCreate=(t,e)=>new xe({shape:()=>t,unknownKeys:"strict",catchall:Ne.create(),typeName:I.ZodObject,...B(e)});xe.lazycreate=(t,e)=>new xe({shape:t,unknownKeys:"strip",catchall:Ne.create(),typeName:I.ZodObject,...B(e)});var at=class extends F{_parse(e){let{ctx:n}=this._processInputParams(e),s=this._def.options;function r(o){for(let a of o)if(a.result.status==="valid")return a.result;for(let a of o)if(a.result.status==="dirty")return n.common.issues.push(...a.ctx.common.issues),a.result;let i=o.map(a=>new Se(a.ctx.common.issues));return D(n,{code:O.invalid_union,unionErrors:i}),M}if(n.common.async)return Promise.all(s.map(async o=>{let i={...n,common:{...n.common,issues:[]},parent:null};return{result:await o._parseAsync({data:n.data,path:n.path,parent:i}),ctx:i}})).then(r);{let o,i=[];for(let c of s){let l={...n,common:{...n.common,issues:[]},parent:null},y=c._parseSync({data:n.data,path:n.path,parent:l});if(y.status==="valid")return y;y.status==="dirty"&&!o&&(o={result:y,ctx:l}),l.common.issues.length&&i.push(l.common.issues)}if(o)return n.common.issues.push(...o.ctx.common.issues),o.result;let a=i.map(c=>new Se(c));return D(n,{code:O.invalid_union,unionErrors:a}),M}}get options(){return this._def.options}};at.create=(t,e)=>new at({options:t,typeName:I.ZodUnion,...B(e)});var Fe=t=>t instanceof dt?Fe(t.schema):t instanceof De?Fe(t.innerType()):t instanceof lt?[t.value]:t instanceof ut?t.options:t instanceof ft?$.objectValues(t.enum):t instanceof mt?Fe(t._def.innerType):t instanceof ot?[void 0]:t instanceof it?[null]:t instanceof Oe?[void 0,...Fe(t.unwrap())]:t instanceof Le?[null,...Fe(t.unwrap())]:t instanceof Ut||t instanceof ht?Fe(t.unwrap()):t instanceof pt?Fe(t._def.innerType):[],Gt=class t extends F{_parse(e){let{ctx:n}=this._processInputParams(e);if(n.parsedType!==N.object)return D(n,{code:O.invalid_type,expected:N.object,received:n.parsedType}),M;let s=this.discriminator,r=n.data[s],o=this.optionsMap.get(r);return o?n.common.async?o._parseAsync({data:n.data,path:n.path,parent:n}):o._parseSync({data:n.data,path:n.path,parent:n}):(D(n,{code:O.invalid_union_discriminator,options:Array.from(this.optionsMap.keys()),path:[s]}),M)}get discriminator(){return this._def.discriminator}get options(){return this._def.options}get optionsMap(){return this._def.optionsMap}static create(e,n,s){let r=new Map;for(let o of n){let i=Fe(o.shape[e]);if(!i.length)throw new Error(`A discriminator value for key \`${e}\` could not be extracted from all schema options`);for(let a of i){if(r.has(a))throw new Error(`Discriminator property ${String(e)} has duplicate value ${String(a)}`);r.set(a,o)}}return new t({typeName:I.ZodDiscriminatedUnion,discriminator:e,options:n,optionsMap:r,...B(s)})}};function _n(t,e){let n=Me(t),s=Me(e);if(t===e)return{valid:!0,data:t};if(n===N.object&&s===N.object){let r=$.objectKeys(e),o=$.objectKeys(t).filter(a=>r.indexOf(a)!==-1),i={...t,...e};for(let a of o){let c=_n(t[a],e[a]);if(!c.valid)return{valid:!1};i[a]=c.data}return{valid:!0,data:i}}else if(n===N.array&&s===N.array){if(t.length!==e.length)return{valid:!1};let r=[];for(let o=0;o<t.length;o++){let i=t[o],a=e[o],c=_n(i,a);if(!c.valid)return{valid:!1};r.push(c.data)}return{valid:!0,data:r}}else return n===N.date&&s===N.date&&+t==+e?{valid:!0,data:t}:{valid:!1}}var ct=class extends F{_parse(e){let{status:n,ctx:s}=this._processInputParams(e),r=(o,i)=>{if(Xt(o)||Xt(i))return M;let a=_n(o.value,i.value);return a.valid?((Yt(o)||Yt(i))&&n.dirty(),{status:n.value,value:a.data}):(D(s,{code:O.invalid_intersection_types}),M)};return s.common.async?Promise.all([this._def.left._parseAsync({data:s.data,path:s.path,parent:s}),this._def.right._parseAsync({data:s.data,path:s.path,parent:s})]).then(([o,i])=>r(o,i)):r(this._def.left._parseSync({data:s.data,path:s.path,parent:s}),this._def.right._parseSync({data:s.data,path:s.path,parent:s}))}};ct.create=(t,e,n)=>new ct({left:t,right:e,typeName:I.ZodIntersection,...B(n)});var Ie=class t extends F{_parse(e){let{status:n,ctx:s}=this._processInputParams(e);if(s.parsedType!==N.array)return D(s,{code:O.invalid_type,expected:N.array,received:s.parsedType}),M;if(s.data.length<this._def.items.length)return D(s,{code:O.too_small,minimum:this._def.items.length,inclusive:!0,exact:!1,type:"array"}),M;!this._def.rest&&s.data.length>this._def.items.length&&(D(s,{code:O.too_big,maximum:this._def.items.length,inclusive:!0,exact:!1,type:"array"}),n.dirty());let o=[...s.data].map((i,a)=>{let c=this._def.items[a]||this._def.rest;return c?c._parse(new Te(s,i,s.path,a)):null}).filter(i=>!!i);return s.common.async?Promise.all(o).then(i=>ye.mergeArray(n,i)):ye.mergeArray(n,o)}get items(){return this._def.items}rest(e){return new t({...this._def,rest:e})}};Ie.create=(t,e)=>{if(!Array.isArray(t))throw new Error("You must pass an array of schemas to z.tuple([ ... ])");return new Ie({items:t,typeName:I.ZodTuple,rest:null,...B(e)})};var qt=class t extends F{get keySchema(){return this._def.keyType}get valueSchema(){return this._def.valueType}_parse(e){let{status:n,ctx:s}=this._processInputParams(e);if(s.parsedType!==N.object)return D(s,{code:O.invalid_type,expected:N.object,received:s.parsedType}),M;let r=[],o=this._def.keyType,i=this._def.valueType;for(let a in s.data)r.push({key:o._parse(new Te(s,a,s.path,a)),value:i._parse(new Te(s,s.data[a],s.path,a)),alwaysSet:a in s.data});return s.common.async?ye.mergeObjectAsync(n,r):ye.mergeObjectSync(n,r)}get element(){return this._def.valueType}static create(e,n,s){return n instanceof F?new t({keyType:e,valueType:n,typeName:I.ZodRecord,...B(s)}):new t({keyType:Ke.create(),valueType:e,typeName:I.ZodRecord,...B(n)})}},Ot=class extends F{get keySchema(){return this._def.keyType}get valueSchema(){return this._def.valueType}_parse(e){let{status:n,ctx:s}=this._processInputParams(e);if(s.parsedType!==N.map)return D(s,{code:O.invalid_type,expected:N.map,received:s.parsedType}),M;let r=this._def.keyType,o=this._def.valueType,i=[...s.data.entries()].map(([a,c],l)=>({key:r._parse(new Te(s,a,s.path,[l,"key"])),value:o._parse(new Te(s,c,s.path,[l,"value"]))}));if(s.common.async){let a=new Map;return Promise.resolve().then(async()=>{for(let c of i){let l=await c.key,y=await c.value;if(l.status==="aborted"||y.status==="aborted")return M;(l.status==="dirty"||y.status==="dirty")&&n.dirty(),a.set(l.value,y.value)}return{status:n.value,value:a}})}else{let a=new Map;for(let c of i){let l=c.key,y=c.value;if(l.status==="aborted"||y.status==="aborted")return M;(l.status==="dirty"||y.status==="dirty")&&n.dirty(),a.set(l.value,y.value)}return{status:n.value,value:a}}}};Ot.create=(t,e,n)=>new Ot({valueType:e,keyType:t,typeName:I.ZodMap,...B(n)});var Tt=class t extends F{_parse(e){let{status:n,ctx:s}=this._processInputParams(e);if(s.parsedType!==N.set)return D(s,{code:O.invalid_type,expected:N.set,received:s.parsedType}),M;let r=this._def;r.minSize!==null&&s.data.size<r.minSize.value&&(D(s,{code:O.too_small,minimum:r.minSize.value,type:"set",inclusive:!0,exact:!1,message:r.minSize.message}),n.dirty()),r.maxSize!==null&&s.data.size>r.maxSize.value&&(D(s,{code:O.too_big,maximum:r.maxSize.value,type:"set",inclusive:!0,exact:!1,message:r.maxSize.message}),n.dirty());let o=this._def.valueType;function i(c){let l=new Set;for(let y of c){if(y.status==="aborted")return M;y.status==="dirty"&&n.dirty(),l.add(y.value)}return{status:n.value,value:l}}let a=[...s.data.values()].map((c,l)=>o._parse(new Te(s,c,s.path,l)));return s.common.async?Promise.all(a).then(c=>i(c)):i(a)}min(e,n){return new t({...this._def,minSize:{value:e,message:A.toString(n)}})}max(e,n){return new t({...this._def,maxSize:{value:e,message:A.toString(n)}})}size(e,n){return this.min(e,n).max(e,n)}nonempty(e){return this.min(1,e)}};Tt.create=(t,e)=>new Tt({valueType:t,minSize:null,maxSize:null,typeName:I.ZodSet,...B(e)});var Qt=class t extends F{constructor(){super(...arguments),this.validate=this.implement}_parse(e){let{ctx:n}=this._processInputParams(e);if(n.parsedType!==N.function)return D(n,{code:O.invalid_type,expected:N.function,received:n.parsedType}),M;function s(a,c){return Pt({data:a,path:n.path,errorMaps:[n.common.contextualErrorMap,n.schemaErrorMap,_t(),Be].filter(l=>!!l),issueData:{code:O.invalid_arguments,argumentsError:c}})}function r(a,c){return Pt({data:a,path:n.path,errorMaps:[n.common.contextualErrorMap,n.schemaErrorMap,_t(),Be].filter(l=>!!l),issueData:{code:O.invalid_return_type,returnTypeError:c}})}let o={errorMap:n.common.contextualErrorMap},i=n.data;if(this._def.returns instanceof Je){let a=this;return be(async function(...c){let l=new Se([]),y=await a._def.args.parseAsync(c,o).catch(b=>{throw l.addIssue(s(c,b)),l}),u=await Reflect.apply(i,this,y);return await a._def.returns._def.type.parseAsync(u,o).catch(b=>{throw l.addIssue(r(u,b)),l})})}else{let a=this;return be(function(...c){let l=a._def.args.safeParse(c,o);if(!l.success)throw new Se([s(c,l.error)]);let y=Reflect.apply(i,this,l.data),u=a._def.returns.safeParse(y,o);if(!u.success)throw new Se([r(y,u.error)]);return u.data})}}parameters(){return this._def.args}returnType(){return this._def.returns}args(...e){return new t({...this._def,args:Ie.create(e).rest(We.create())})}returns(e){return new t({...this._def,returns:e})}implement(e){return this.parse(e)}strictImplement(e){return this.parse(e)}static create(e,n,s){return new t({args:e||Ie.create([]).rest(We.create()),returns:n||We.create(),typeName:I.ZodFunction,...B(s)})}},dt=class extends F{get schema(){return this._def.getter()}_parse(e){let{ctx:n}=this._processInputParams(e);return this._def.getter()._parse({data:n.data,path:n.path,parent:n})}};dt.create=(t,e)=>new dt({getter:t,typeName:I.ZodLazy,...B(e)});var lt=class extends F{_parse(e){if(e.data!==this._def.value){let n=this._getOrReturnCtx(e);return D(n,{received:n.data,code:O.invalid_literal,expected:this._def.value}),M}return{status:"valid",value:e.data}}get value(){return this._def.value}};lt.create=(t,e)=>new lt({value:t,typeName:I.ZodLiteral,...B(e)});function ds(t,e){return new ut({values:t,typeName:I.ZodEnum,...B(e)})}var ut=class t extends F{_parse(e){if(typeof e.data!="string"){let n=this._getOrReturnCtx(e),s=this._def.values;return D(n,{expected:$.joinValues(s),received:n.parsedType,code:O.invalid_type}),M}if(this._cache||(this._cache=new Set(this._def.values)),!this._cache.has(e.data)){let n=this._getOrReturnCtx(e),s=this._def.values;return D(n,{received:n.data,code:O.invalid_enum_value,options:s}),M}return be(e.data)}get options(){return this._def.values}get enum(){let e={};for(let n of this._def.values)e[n]=n;return e}get Values(){let e={};for(let n of this._def.values)e[n]=n;return e}get Enum(){let e={};for(let n of this._def.values)e[n]=n;return e}extract(e,n=this._def){return t.create(e,{...this._def,...n})}exclude(e,n=this._def){return t.create(this.options.filter(s=>!e.includes(s)),{...this._def,...n})}};ut.create=ds;var ft=class extends F{_parse(e){let n=$.getValidEnumValues(this._def.values),s=this._getOrReturnCtx(e);if(s.parsedType!==N.string&&s.parsedType!==N.number){let r=$.objectValues(n);return D(s,{expected:$.joinValues(r),received:s.parsedType,code:O.invalid_type}),M}if(this._cache||(this._cache=new Set($.getValidEnumValues(this._def.values))),!this._cache.has(e.data)){let r=$.objectValues(n);return D(s,{received:s.data,code:O.invalid_enum_value,options:r}),M}return be(e.data)}get enum(){return this._def.values}};ft.create=(t,e)=>new ft({values:t,typeName:I.ZodNativeEnum,...B(e)});var Je=class extends F{unwrap(){return this._def.type}_parse(e){let{ctx:n}=this._processInputParams(e);if(n.parsedType!==N.promise&&n.common.async===!1)return D(n,{code:O.invalid_type,expected:N.promise,received:n.parsedType}),M;let s=n.parsedType===N.promise?n.data:Promise.resolve(n.data);return be(s.then(r=>this._def.type.parseAsync(r,{path:n.path,errorMap:n.common.contextualErrorMap})))}};Je.create=(t,e)=>new Je({type:t,typeName:I.ZodPromise,...B(e)});var De=class extends F{innerType(){return this._def.schema}sourceType(){return this._def.schema._def.typeName===I.ZodEffects?this._def.schema.sourceType():this._def.schema}_parse(e){let{status:n,ctx:s}=this._processInputParams(e),r=this._def.effect||null,o={addIssue:i=>{D(s,i),i.fatal?n.abort():n.dirty()},get path(){return s.path}};if(o.addIssue=o.addIssue.bind(o),r.type==="preprocess"){let i=r.transform(s.data,o);if(s.common.async)return Promise.resolve(i).then(async a=>{if(n.value==="aborted")return M;let c=await this._def.schema._parseAsync({data:a,path:s.path,parent:s});return c.status==="aborted"?M:c.status==="dirty"?et(c.value):n.value==="dirty"?et(c.value):c});{if(n.value==="aborted")return M;let a=this._def.schema._parseSync({data:i,path:s.path,parent:s});return a.status==="aborted"?M:a.status==="dirty"?et(a.value):n.value==="dirty"?et(a.value):a}}if(r.type==="refinement"){let i=a=>{let c=r.refinement(a,o);if(s.common.async)return Promise.resolve(c);if(c instanceof Promise)throw new Error("Async refinement encountered during synchronous parse operation. Use .parseAsync instead.");return a};if(s.common.async===!1){let a=this._def.schema._parseSync({data:s.data,path:s.path,parent:s});return a.status==="aborted"?M:(a.status==="dirty"&&n.dirty(),i(a.value),{status:n.value,value:a.value})}else return this._def.schema._parseAsync({data:s.data,path:s.path,parent:s}).then(a=>a.status==="aborted"?M:(a.status==="dirty"&&n.dirty(),i(a.value).then(()=>({status:n.value,value:a.value}))))}if(r.type==="transform")if(s.common.async===!1){let i=this._def.schema._parseSync({data:s.data,path:s.path,parent:s});if(!$e(i))return M;let a=r.transform(i.value,o);if(a instanceof Promise)throw new Error("Asynchronous transform encountered during synchronous parse operation. Use .parseAsync instead.");return{status:n.value,value:a}}else return this._def.schema._parseAsync({data:s.data,path:s.path,parent:s}).then(i=>$e(i)?Promise.resolve(r.transform(i.value,o)).then(a=>({status:n.value,value:a})):M);$.assertNever(r)}};De.create=(t,e,n)=>new De({schema:t,typeName:I.ZodEffects,effect:e,...B(n)});De.createWithPreprocess=(t,e,n)=>new De({schema:e,effect:{type:"preprocess",transform:t},typeName:I.ZodEffects,...B(n)});var Oe=class extends F{_parse(e){return this._getType(e)===N.undefined?be(void 0):this._def.innerType._parse(e)}unwrap(){return this._def.innerType}};Oe.create=(t,e)=>new Oe({innerType:t,typeName:I.ZodOptional,...B(e)});var Le=class extends F{_parse(e){return this._getType(e)===N.null?be(null):this._def.innerType._parse(e)}unwrap(){return this._def.innerType}};Le.create=(t,e)=>new Le({innerType:t,typeName:I.ZodNullable,...B(e)});var mt=class extends F{_parse(e){let{ctx:n}=this._processInputParams(e),s=n.data;return n.parsedType===N.undefined&&(s=this._def.defaultValue()),this._def.innerType._parse({data:s,path:n.path,parent:n})}removeDefault(){return this._def.innerType}};mt.create=(t,e)=>new mt({innerType:t,typeName:I.ZodDefault,defaultValue:typeof e.default=="function"?e.default:()=>e.default,...B(e)});var pt=class extends F{_parse(e){let{ctx:n}=this._processInputParams(e),s={...n,common:{...n.common,issues:[]}},r=this._def.innerType._parse({data:s.data,path:s.path,parent:{...s}});return Et(r)?r.then(o=>({status:"valid",value:o.status==="valid"?o.value:this._def.catchValue({get error(){return new Se(s.common.issues)},input:s.data})})):{status:"valid",value:r.status==="valid"?r.value:this._def.catchValue({get error(){return new Se(s.common.issues)},input:s.data})}}removeCatch(){return this._def.innerType}};pt.create=(t,e)=>new pt({innerType:t,typeName:I.ZodCatch,catchValue:typeof e.catch=="function"?e.catch:()=>e.catch,...B(e)});var Dt=class extends F{_parse(e){if(this._getType(e)!==N.nan){let s=this._getOrReturnCtx(e);return D(s,{code:O.invalid_type,expected:N.nan,received:s.parsedType}),M}return{status:"valid",value:e.data}}};Dt.create=t=>new Dt({typeName:I.ZodNaN,...B(t)});var Ur=Symbol("zod_brand"),Ut=class extends F{_parse(e){let{ctx:n}=this._processInputParams(e),s=n.data;return this._def.type._parse({data:s,path:n.path,parent:n})}unwrap(){return this._def.type}},Bt=class t extends F{_parse(e){let{status:n,ctx:s}=this._processInputParams(e);if(s.common.async)return(async()=>{let o=await this._def.in._parseAsync({data:s.data,path:s.path,parent:s});return o.status==="aborted"?M:o.status==="dirty"?(n.dirty(),et(o.value)):this._def.out._parseAsync({data:o.value,path:s.path,parent:s})})();{let r=this._def.in._parseSync({data:s.data,path:s.path,parent:s});return r.status==="aborted"?M:r.status==="dirty"?(n.dirty(),{status:"dirty",value:r.value}):this._def.out._parseSync({data:r.value,path:s.path,parent:s})}}static create(e,n){return new t({in:e,out:n,typeName:I.ZodPipeline})}},ht=class extends F{_parse(e){let n=this._def.innerType._parse(e),s=r=>($e(r)&&(r.value=Object.freeze(r.value)),r);return Et(n)?n.then(r=>s(r)):s(n)}unwrap(){return this._def.innerType}};ht.create=(t,e)=>new ht({innerType:t,typeName:I.ZodReadonly,...B(e)});function os(t,e){let n=typeof t=="function"?t(e):typeof t=="string"?{message:t}:t;return typeof n=="string"?{message:n}:n}function ls(t,e={},n){return t?Ze.create().superRefine((s,r)=>{let o=t(s);if(o instanceof Promise)return o.then(i=>{if(!i){let a=os(e,s),c=a.fatal??n??!0;r.addIssue({code:"custom",...a,fatal:c})}});if(!o){let i=os(e,s),a=i.fatal??n??!0;r.addIssue({code:"custom",...i,fatal:a})}}):Ze.create()}var Br={object:xe.lazycreate},I;(function(t){t.ZodString="ZodString",t.ZodNumber="ZodNumber",t.ZodNaN="ZodNaN",t.ZodBigInt="ZodBigInt",t.ZodBoolean="ZodBoolean",t.ZodDate="ZodDate",t.ZodSymbol="ZodSymbol",t.ZodUndefined="ZodUndefined",t.ZodNull="ZodNull",t.ZodAny="ZodAny",t.ZodUnknown="ZodUnknown",t.ZodNever="ZodNever",t.ZodVoid="ZodVoid",t.ZodArray="ZodArray",t.ZodObject="ZodObject",t.ZodUnion="ZodUnion",t.ZodDiscriminatedUnion="ZodDiscriminatedUnion",t.ZodIntersection="ZodIntersection",t.ZodTuple="ZodTuple",t.ZodRecord="ZodRecord",t.ZodMap="ZodMap",t.ZodSet="ZodSet",t.ZodFunction="ZodFunction",t.ZodLazy="ZodLazy",t.ZodLiteral="ZodLiteral",t.ZodEnum="ZodEnum",t.ZodEffects="ZodEffects",t.ZodNativeEnum="ZodNativeEnum",t.ZodOptional="ZodOptional",t.ZodNullable="ZodNullable",t.ZodDefault="ZodDefault",t.ZodCatch="ZodCatch",t.ZodPromise="ZodPromise",t.ZodBranded="ZodBranded",t.ZodPipeline="ZodPipeline",t.ZodReadonly="ZodReadonly"})(I||(I={}));var Fr=(t,e={message:`Input not instance of ${t.name}`})=>ls(n=>n instanceof t,e),us=Ke.create,fs=tt.create,Wr=Dt.create,Hr=nt.create,ms=st.create,zr=rt.create,Vr=xt.create,$r=ot.create,Kr=it.create,Zr=Ze.create,Jr=We.create,Xr=Ne.create,Yr=Rt.create,Gr=He.create,qr=xe.create,Qr=xe.strictCreate,eo=at.create,to=Gt.create,no=ct.create,so=Ie.create,ro=qt.create,oo=Ot.create,io=Tt.create,ao=Qt.create,co=dt.create,lo=lt.create,uo=ut.create,fo=ft.create,mo=Je.create,po=De.create,ho=Oe.create,go=Le.create,yo=De.createWithPreprocess,wo=Bt.create,bo=()=>us().optional(),ko=()=>fs().optional(),vo=()=>ms().optional(),_o={string:(t=>Ke.create({...t,coerce:!0})),number:(t=>tt.create({...t,coerce:!0})),boolean:(t=>st.create({...t,coerce:!0})),bigint:(t=>nt.create({...t,coerce:!0})),date:(t=>rt.create({...t,coerce:!0}))};var Eo=M;return {z:g}})();
// lib/messages.ts
const part1=(()=>{
const {z}=ZOD;

                                                              
const id=z.string().uuid();
const before=z.object({sent:z.number().int().nonnegative(),id}).strict();
const actions=z.discriminatedUnion("action",[
 z.object({action:z.literal("messageCount"),stamp:id}).strict(),
 z.object({action:z.literal("messageList"),stamp:id,pending:z.boolean().optional(),before:before.optional()}).strict(),
 z.object({action:z.literal("messageSend"),stamp:id,id,target:id,text:z.string().trim().min(1).max(500).refine(t=>!t.includes(String.fromCharCode(0)))}).strict(),
 z.object({action:z.literal("messageConfirm"),stamp:id,id}).strict()
]);

// A message belongs to two specific accounts, never to a class, name or reusable login.
async function messageRequest(db           ,p      ,raw                       ,reject                                   ){
 const director=p.role==='director';
 if((!director&&p.role!=='teacher')||raw.stamp!==p.stamp)reject(403,'로그인 정보를 확인해 주세요.');
 const parsed=actions.safeParse(raw);
 if(!parsed.success)return reject(422,'받는 선생님과 메시지 내용(1~500자)을 확인해 주세요.');
 const q=parsed.data;
 const me="EXISTS (SELECT 1 FROM members m JOIN schools s ON s.id=m.school WHERE m.id=? AND m.school=? AND m.stamp=? AND m.role=? AND s.active=1)";
 const auth=[p.id,p.school,p.stamp,p.role];
 if(q.action==='messageSend'){
  if(!director)reject(403,'원장님만 보낼 수 있어요.');
  // The client keeps this ID for retries if the response is lost.
  await db.prepare("INSERT INTO teacher_messages(id,school,sender,recipient,body,sent) SELECT ?,?,?,t.id,?,? FROM members t WHERE t.id=? AND t.role='teacher' AND t.school=? AND "+me+" ON CONFLICT(id) DO NOTHING")
   .bind(q.id,p.school,p.id,q.text,Date.now(),q.target,p.school,...auth).run();
  const sent=await db.prepare('SELECT sent FROM teacher_messages WHERE id=? AND school=? AND sender=? AND recipient=? AND body=? AND '+me)
   .bind(q.id,p.school,p.id,q.target,q.text,...auth).first();
  return sent||reject(409,'전송되지 않았어요. 받는 선생님을 다시 확인해 주세요.')
 }
 if(q.action==='messageConfirm'){
  if(director)reject(403,'받은 선생님만 확인할 수 있어요.');
  const condition='id=? AND school=? AND recipient=? AND '+me;
  const keys=[q.id,p.school,p.id,...auth];
  await db.prepare('UPDATE teacher_messages SET confirmed=MAX(sent,?) WHERE confirmed IS NULL AND '+condition).bind(Date.now(),...keys).run();
  const receipt=await db.prepare('SELECT confirmed FROM teacher_messages WHERE '+condition).bind(...keys).first();
  return receipt||reject(404,'받은 메시지를 찾을 수 없어요.')
 }
 const scope='a.school=? AND a.'+(director?'sender':'recipient')+'=? AND '+me;
 const args=[p.school,p.id,...auth];
 const badge=await db.prepare('SELECT COUNT(*) AS pending FROM teacher_messages a WHERE '+scope+' AND a.confirmed IS NULL').bind(...args).first();
 if(q.action==='messageCount')return badge;
 const roster=director?(await db.prepare("SELECT t.id,t.label,t.mask,COALESCE(l.handle,t.email) AS handle FROM members t LEFT JOIN logins l ON l.member=t.id WHERE t.school=? AND t.role='teacher' AND "+me+" ORDER BY t.label,t.id").bind(p.school,...auth).all()).results:[];
 const cursor=q.before;
 const rows=(await db.prepare('SELECT a.id,a.body,a.sent,a.confirmed,t.label,COALESCE(l.handle,t.email) AS handle FROM teacher_messages a JOIN members t ON t.id=a.recipient AND t.school=a.school LEFT JOIN logins l ON l.member=t.id WHERE '+scope+
  (q.pending?' AND a.confirmed IS NULL':'')+(cursor?' AND (a.sent,a.id)<(?,?)':'')+' ORDER BY a.sent DESC,a.id DESC LIMIT 21')
  .bind(...args,...(cursor?[cursor.sent,cursor.id]:[])).all()).results;
 return {...badge,roster,items:rows.slice(0,20),more:rows.length>20}
}

return {messageRequest};
})();
// lib/reviews.ts
const part2=(()=>{
                                        
                            
                                                                   
                                                                            
                                                                                                
                                                                                                                                        
                                                                                                            
                                                                                                                          
                                                           
const addDays=(d       ,n       )=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
const weekday=(d       )=>new Date(d).getUTCDay();
const normalize=(r    )=>r.name.normalize('NFC').trim().replace(/\s+/g,'');
const identity=(r    )=>JSON.stringify([r.sub,normalize(r),r.tag||'',r.studentKey||r.family||r.id]);
const shown=(r    )=>r.name+(r.tag?' ('+r.tag+')':'');
const absent=(r    ,d       )=>['x','o','n'].includes(r.marks[d]);
const blocked=(b     ,r    )=>b.removedSubjects?.includes(r.sub)||!b.settings[r.sub];
const hash=async(value        )=>{
 const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)));
 return Array.from(new Uint8Array(buf),x=>x.toString(16).padStart(2,'0')).join('')
};
const part=(r    ,what       ,time        ,length        )     =>({sub:r.sub,name:shown(r),what,time,length});
const lesson=(s        )=>part(s.row,s.from?'보강':s.row.camp?'특강':s.row.once?'1회':'정규',s.time,s.end-s.time);
function append   (map                ,key       ,value  ){
 const prev=map.get(key);if(prev)prev.push(value);else map.set(key,[value])
}

// New conflicts use dates from today onwards. Inspect each day in the next
// 90 days and representative future weeks around every schedule boundary.
// Historical absences and closure records are checked separately.
function detectReviews(b     ,today       ,cutoff       ,policy       ){
 const separate=new Set((b.separateStudents||[]).map(([a,c])=>a+'/'+c));
 const groups=new Map             (),byId=new Map(b.db.map(r=>[r.id,r]));
 const regular=Array.from({length:7},()=>[]         ),camps=new Map              (),booked=new Map                  ();
 const dates=new Set        (),end=addDays(today,90),lastWeek=addDays(today,83);
 for(let i=0;i<90;i++)dates.add(addDays(today,i));
 const exception=(d       )=>{if(d>=today){dates.add(d);if(d>=lastWeek)dates.add(addDays(d,7))}};
 const boundary=(d       )=>{if(d>=end)for(let i=0;i<7;i++)dates.add(addDays(d,i))};
 const days=b.settings.map(()=>new Map                ());
 const closed=(sub       ,d       )=>{
  const seen=days[sub];
  if(!seen.has(d))seen.set(d,policy.isClosed(b,sub,d));
  return seen.get(d) 
 };
 for(const c of b.closures||[]){boundary(c.start);boundary(addDays(c.end,1))}
 for(const d of b.holidayOpenDays||[])exception(d);
 function add(kind     ,key        ,rows      ,detail       ,pattern        ,unlinked=false){
  const k=JSON.stringify([kind,key]);
  let value=groups.get(k);
  if(!value){value={kind,people:new Set(),subjects:new Set(),patterns:new Set(),examples:[],dates:new Set(),distinct:true};groups.set(k,value)}
  for(const r of rows){value.people.add(identity(r));value.subjects.add(r.sub)}
  for(const p of detail.parts)value.subjects.add(p.sub);
  value.distinct&&=unlinked;
  value.patterns.add(JSON.stringify(pattern));value.dates.add(detail.date);
  if(value.examples.length<120)value.examples.push(detail)
 }
 function holiday(r    ,d       ,what       ,time        ,length        ,from        ){
  if(d<cutoff||!closed(r.sub,d))return;
  add('closed',identity(r),[r],{date:d,parts:[part(r,what,time,length)],from},[d,r.id,what,time,length,from])
 }
 for(const r of b.db){
  if(blocked(b,r))continue;
  const seen=new Set        ();
  for(const [d,v] of Object.entries(r.marks)){
   if(v==='o'||v==='x'||v==='n')exception(d);
   seen.add(d);if(closed(r.sub,d))holiday(r,d,v==='p'?'출석':v==='o'?'보강 완료 표시':v==='n'?'보강 없음 표시':'결석',policy.at(r,d),r.duration)
  }
  for(const [d,v] of Object.entries(r.videoMarks||{}))holiday(r,d,v==='p'?'개별 일정 출석':'개별 일정 결석');
  if(r.withdrawn)continue;
  // A repeating timetable on a holiday isn't evidence of an actual class.
  for(const [d,t] of Object.entries(r.special)){
   exception(d);if(!seen.has(d))holiday(r,d,'개별 수업',t,r.duration);
   seen.add(d)
  }
  if(r.once&&!seen.has(r.start))holiday(r,r.start,'1회 수업',policy.at(r,r.start),r.duration);
  if(r.camp){
   for(const d of r.camp.dates){
    if(d>=today){append(camps,d,r);exception(d)}
    if(!seen.has(d))holiday(r,d,'특강',policy.at(r,d),r.duration)
   }
   continue
  }
  if(r.end&&r.end<=today||r.once&&r.start<today)continue;
  const first=r.start<today?today:r.start;
  const next=addDays(first,(r.w+7-weekday(first))%7);
  if(r.end&&next>=r.end)continue;
  if(r.provisional||r.unknown||policy.at(r,next)<0){
   add('unknown',identity(r),[r],{date:next,parts:[part(r,'시간 미확정')]},[r.id,r.w,r.start,r.end,r.provisional,r.unknown])
  }
  regular[r.w].push(r);
  boundary(r.start);if(r.end)boundary(r.end);
  for(const d of Object.keys(r.times))boundary(d)
 }
 for(const k of b.bookings){
  const r=byId.get(k.id);
  if(!r||blocked(b,r)||k.sub!==r.sub)continue;
  holiday(r,k.date,'보강 예약',k.start,k.length,k.from);
  if(k.date<today){
   if(k.date>=cutoff&&r.marks[k.from]==='x')add('overdue',identity(r),[r],
    {date:k.date,parts:[part(r,'보강',k.start,k.length)],from:k.from},[k.id,k.date,k.from,k.start,k.length]);
   continue
  }
  exception(k.date);append(booked,k.date,{row:r,time:k.start,end:k.start+k.length,from:k.from})
 }
 for(const d of [...dates].sort()){
  if(d>'2200-12-31')continue;
  const w=weekday(d),overrides=camps.get(d)||[];
  const names=new Map                  (),rooms=new Map                  ();
  const paused=new Map                ();
  const resting=(sub       )=>{if(!paused.has(sub))paused.set(sub,closed(sub,d));return paused.get(sub)};
  function insert(s        ){
   if(resting(s.row.sub))return;
   append(names,normalize(s.row),s);
   if(b.settings[s.row.sub].limit)append(rooms,String(s.row.sub),s)
  }
  for(const r of [...regular[w],...overrides]){
   if(resting(r.sub)||absent(r,d)||!r.camp&&(r.start>d||r.end&&r.end<=d||r.once&&r.start!==d))continue;
   const temp=r.once||r.camp?undefined:overrides.find(x=>x.sub===r.sub&&x.camp?.mode!=='keep'&&policy.sameLearner(x,r))?.camp;
   if(temp?.mode==='skip'||(r.provisional||r.unknown)&&r.special[d]===undefined&&temp?.time===undefined)continue;
   const t=temp?.time??policy.at(r,d);
   if(t>=0)insert({row:r,time:t,end:t+r.duration})
  }
  for(const s of booked.get(d)||[])insert(s);
  for(const [name,items] of names){
   if(items.length<2)continue;
   items.sort((a,b)=>a.time-b.time||a.row.id-b.row.id);
   for(let i=0;i<items.length;i++){
    const x=items[i];
    for(let j=i+1;j<items.length&&items[j].time<x.end;j++){
     const y=items[j],a=x.row,c=y.row;
     if(x.from&&y.from||!x.from&&!y.from&&a.sub===c.sub)continue;
     // Only the confirmed pair is exempt. Other students with this name still need review.
     if(separate.size&&a.studentKey&&c.studentKey&&separate.has([a.studentKey,c.studentKey].sort().join('/')))continue;
     const makeup=x.from||y.from;
     if(makeup&&!policy.sameLearner(a,c)&&a.sub===c.sub)continue;
     const exact=makeup||a.camp||c.camp||a.once||c.once||a.special[d]!==undefined||c.special[d]!==undefined;
     const detail={date:d,parts:[lesson(x),lesson(y)],minutes:Math.min(x.end,y.end)-y.time};
     add(makeup?'makeup':'names',name,[a,c],detail,[exact?d:w,a.id,c.id,x.time,x.end,y.time,y.end,x.from,y.from],
      !makeup&&(!a.studentKey||a.studentKey!==c.studentKey))
    }
   }
  }
  for(const [room,list] of rooms){
   const sub=Number(room),limit=b.settings[sub].limit;
   if(list.length<=limit)continue;
   const points=list.flatMap(x=>[[x.time,1],[x.end,-1]]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
   let n=0,peak=0,when=0;
   for(const [t,v] of points){n+=v;if(n>peak){peak=n;when=t}}
   if(peak<=limit)continue;
   const crowd=list.filter(s=>s.time<=when&&when<s.end);
   const exact=crowd.some(s=>s.from||s.row.once||s.row.camp||s.row.special[d]!==undefined);
   add('capacity',sub,[],{date:d,count:peak,limit,parts:[{sub,what:'정원 초과',time:when}]},
    [exact?d:w,limit,when,crowd.map(s=>[s.row.id,s.time,s.end,s.from]).sort()])
  }
 }
 return [...groups.values()]
}

                                                                          
                                                                  
                                                                     
                                       
                                              
const choices=['different','time','adjust','talk'];
const decisions=['resolve','distinct','discuss','reopen'];
const visible=(p         ,sub       )=>!!(p.mask&(1<<sub));
const closedDecision=(x       )=>x==='resolve'||x==='distinct';
const priority={overdue:0,names:1,makeup:2,capacity:3,closed:4,unknown:5};
async function reviewRequest(db           ,user         ,body                       ,today       ,cutoff       ,
 load                                        ,policy       ,reject     ){
 const write=body.action==='reviewSave',director=user.role==='director';
 const forbidden=()=>reject(403,'담당 과목과 확인 권한을 확인해 주세요.');
 const stale=()=>reject(409,'일정이나 의견이 바뀌었어요. 창을 닫고 최신 내용을 확인한 뒤 다시 선택해 주세요.');
 if(body.stamp!==user.stamp||!director&&user.role!=='teacher')return forbidden();
 const operation=String(body.operation||'');
 if(write&&!(director?decisions:choices).includes(operation))return forbidden();
 if(write&&(typeof body.note!=='string'||body.note.length>160||typeof body.topic!=='string'||typeof body.signature!=='string'))return reject(422,'의견은 160자 이내로 적어 주세요.');
 const head=await db.prepare('SELECT rev,(SELECT MAX(updated) FROM schedule_reviews WHERE school=?) AS latest FROM schools WHERE id=? AND active=1')
  .bind(user.school,user.school).first                                 ();
 if(!head)return forbidden();
 if(write&&head.rev!==body.rev)return stale();
 const token=[today,head.rev,head.latest||0,user.stamp].join('/');
 if(!write&&body.seen===token)return {same:true,token,rev:head.rev};
 const source=await load(head.rev);
 if(!source)return stale();
 const {book,actor}=source;
 const groups=detectReviews(book,today,cutoff,policy).filter(g=>[...g.subjects].some(s=>visible(actor,s)));
 const existing=new Map              ();
 if(groups.length){
  const result=await db.prepare('SELECT topic,version,state,updated FROM schedule_reviews WHERE school=?').bind(actor.school).all       ();
  for(const v of result.results)existing.set(v.topic,v)
 }
 const list=[];
 for(const group of groups){
  const {kind,subjects,patterns,people,distinct}=group;
  const topic=await hash([actor.school,kind,[...people].sort(),[...subjects].sort()]);
  if(write&&body.topic!==topic)continue;
  const signature=await hash([...patterns].sort());
  const saved=existing.get(topic);
  const prior                =saved&&JSON.parse(saved.state);
  const version=saved?.version||0;
  const state      =prior&&(prior.signature===signature||prior.decision==='distinct'&&distinct)?prior:{signature,decision:'',responses:[]};
  const done=closedDecision(state.decision);
  if(write){
   if(!director&&done)return stale();
   if(body.signature!==signature||body.version!==version||done!==(operation==='reopen'))return stale();
   if(operation==='distinct'&&!distinct)return forbidden();
   const opinion={by:actor.id,label:actor.label,choice:operation,note:(body.note          ).trim(),at:Date.now()};
   if(director)state.decision=operation==='reopen'?'':operation;
   state.signature=signature;
   state.responses=state.responses.filter(x=>x.by!==actor.id);
   if(operation!=='reopen')state.responses.push(opinion);
   // The schedule and the caller's assignment must still match. A late reply
   // must never overwrite another person's response or reopen a resolved item.
   const result=await db.prepare(`INSERT INTO schedule_reviews(school,topic,version,updated,state)
    SELECT ?,?,?,MAX(?,COALESCE((SELECT MAX(updated)+1 FROM schedule_reviews WHERE school=?),0)),?
    WHERE EXISTS(SELECT 1 FROM schools s JOIN members m ON m.school=s.id
     WHERE s.id=? AND s.active=1 AND s.rev=? AND m.id=? AND m.stamp=? AND m.role=?)
    AND COALESCE((SELECT version FROM schedule_reviews WHERE school=? AND topic=?),0)=?
    ON CONFLICT(school,topic) DO UPDATE SET version=excluded.version,updated=excluded.updated,state=excluded.state`)
    .bind(actor.school,topic,version+1,Date.now(),actor.school,JSON.stringify(state),actor.school,head.rev,actor.id,actor.stamp,actor.role,actor.school,topic,version).run();
   if(!result.meta.changes)return stale();
   return {ok:true}
  }
  if(done&&!director)continue;
  const details=group.examples.map(item=>{
   const parts=item.parts.filter(p=>visible(actor,p.sub));
   if(!parts.length)return null;
   if(parts.length!==item.parts.length)return {date:item.date,parts};
   return {...item,parts}
  }).filter(x=>x!==null).sort((a,b)=>a.date.localeCompare(b.date));
  if(!details.length)continue;
  const responses=state.responses.filter(x=>director||x.by===actor.id)
   .map(({by,label,choice,note,at})=>({mine:by===actor.id,label,choice,note,at}));
  const status=state.decision||(responses.length?'reviewed':'waiting');
  list.push({kind,topic,signature,version,done,status,distinct:director&&distinct,
   details:details.slice(0,12),more:details.length>12,days:director?group.dates.size:new Set(details.map(x=>x.date)).size,responses})
 }
 if(write)return forbidden();
 list.sort((x,y)=>priority[x.kind]-priority[y.kind]||x.details[0].date.localeCompare(y.details[0].date));
 return {token,rev:head.rev,list}
}

return {detectReviews,reviewRequest};
})();
// lib/history.ts
const part3=(()=>{
// Version 1.0 pages are objects. Only cold monthly pages can be encoded as arrays.
// SQLite's existing json_valid(body) constraint and atomic revision stay intact.
const utf8=new TextEncoder();
const tag='onda-month-gzip-1';
const maxPage=1_800_000;
function boundary(now       ){
 const local=new Date(now+9*3600000);
 const year=local.getUTCFullYear(),month=local.getUTCMonth()-3;
 const day=Math.min(local.getUTCDate(),new Date(Date.UTC(year,month+1,0)).getUTCDate());
 return new Date(Date.UTC(year,month,day)).toISOString().slice(0,10)
}
function base64(bytes           ){
 let binary='';
 for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
 return btoa(binary)
}
function verify(ok        )           {if(!ok)throw Error('Damaged monthly attendance data')}
async function transform(input           ,expand        ,limit       ){
 const stream=expand?new DecompressionStream('gzip'):new CompressionStream('gzip');
 const writer=stream.writable.getWriter(),reader=stream.readable.getReader();
 const feed=(async()=>{await writer.write(input);await writer.close()})();
 const drain=(async()=>{
  const chunks             =[];
  let size=0;
  for(;;){
   const chunk=await reader.read();
   if(chunk.done)break;
   size+=chunk.value.length;
   if(size>limit){await reader.cancel();throw Error('Monthly data limit exceeded')}
   chunks.push(chunk.value)
  }
  const result=new Uint8Array(size);
  let at=0;
  for(const chunk of chunks){result.set(chunk,at);at+=chunk.length}
  return result
 })();
 return (await Promise.all([drain,feed]))[0]
}
async function unpack(key       ,body       ){
 if(body.startsWith('{'))return body;
 const data=JSON.parse(body);
 verify(Array.isArray(data)&&data.length===4&&data[0]===tag&&data[1]===key&&/^\d+\/\d{4}-\d{2}$/.test(key));
 const n=data[2];
 verify(Number.isSafeInteger(n)&&n>0&&n<=maxPage&&typeof data[3]==='string'&&data[3].length<=maxPage);
 const binary=atob(data[3]),bytes=new Uint8Array(binary.length);
 for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
 const plain=await transform(bytes,true,n);
 verify(plain.length===n&&plain[0]===123);
 return new TextDecoder('utf-8',{fatal:true,ignoreBOM:false}).decode(plain)
}
async function pack(key       ,body       ){
 const plain=utf8.encode(body);
 if(plain.length<180||plain.length>maxPage)return body;
 const encoded=JSON.stringify([tag,key,plain.length,base64(await transform(plain,false,maxPage+65536))]);
 if(encoded.length>=plain.length)return body;
 // Verify the exact UTF-8 round trip before scheduling the SQL update.
 verify(await unpack(key,encoded)===body);
 return encoded
}

return {maxPage,boundary,unpack,pack};
})();
// lib/parts.ts
const part4=(()=>{
const {boundary,pack,unpack,maxPage}=part3;
                                          
                            
                                      
                                      
                                                                                                                   
                                                    
                                                                                                                  
class SectionTooLarge extends Error {}
const encoder=new TextEncoder();
const bytes=(v       )=>encoder.encode(v).length;
const fields=['marks','videoMarks','special','notes','memoLog','handled']         ;
                                                      

// One stable key per student, irrespective of the number of lessons. A compact
// page holds a few students in one month to reduce D1 reads. The roster (period
// '') holds schedules, never the historical marks. Split lanes stay independent.
const student=(r    )=>r.studentKey||'row-'+r.id;
function laneFor(r    ){
 let v=2166136261;
 for(const ch of student(r))v=Math.imul(v^ch.charCodeAt(0),16777619);
 return v&31
}
                                                           
                               
const partKey=(lane       ,period       )=>lane+'/'+period;
function split(b     ,cut=''){
 // Keep the recent part of the boundary month separate. Only this one
 // month may have a second page per lane. No schema migration is needed.
 const periodFor=(date       )=>{
  const month=date.slice(0,7);
  return cut&&month===cut.slice(0,7)&&date.slice(0,10)>=cut?month+'~':month
 };
 const {db,bookings,...other}=b;
 const header=JSON.stringify({...other,db:[],bookings:[]});
 const pages=new Map             ();
 const ids=new Map            ();
 const get=(id       ,lane       ,period       )=>{
  const k=partKey(lane,period);
  let page=pages.get(k);
  if(!page){page=Object.create(null)        ;pages.set(k,page)}
  return page[id]??={rows:{}}
 };
 for(const r of db){
  if(ids.has(r.id))throw Error('duplicate class');
  ids.set(r.id,r);
  const lane=laneFor(r),sid=student(r),staticRow={...r};
  for(const field of fields){
   const dates=r[field];if(!dates)continue;
   staticRow[field]={};
   for(const date of Object.keys(dates)){
    const section=get(sid,lane,periodFor(date));
    const values=section.rows[r.id]??={};
    const dict=(values[field]??={})                          ;
    dict[date]=dates[date]
   }
  }
  get(sid,lane,'').rows[r.id]=staticRow
 }
 for(const booking of bookings){
  const r=ids.get(booking.id);if(!r)throw Error('missing absence');
  (get(student(r),laneFor(r),periodFor(booking.date)).bookings??=[]).push(booking)
 }
 const raw=new Map               ();
 for(const [key,page] of pages)raw.set(key,JSON.stringify(page));
 return {header,raw}
}
function join(header       ,raw                   ){
 const data=JSON.parse(header)        ;
 if(data.db.length||data.bookings.length)throw Error('expected a new database');
 const rows=new Map            ();
 for(const key of [...raw.keys()].sort()){
  const page=JSON.parse(raw.get(key) )        ;
  for(const [sid,slice] of Object.entries(page)){
   if(key.endsWith('/')){
    for(const x of Object.values(slice.rows)){
     const r=x       ;
     if(student(r)!==sid||rows.has(r.id)||key!==partKey(laneFor(r),''))throw Error('invalid roster');
     rows.set(r.id,r)
    }
    continue
   }
   for(const [id,values] of Object.entries(slice.rows)){
    const r=rows.get(+id);
    if(!r||student(r)!==sid)throw Error('unmatched monthly history');
    for(const f of fields)if(values[f])Object.assign(r[f]??={},values[f])
   }
   for(const k of slice.bookings||[]){
    const r=rows.get(k.id);if(!r||student(r)!==sid)throw Error('unmatched booking');
    data.bookings.push(k)
   }
  }
 }
 data.db=[...rows.values()].sort((a,b)=>a.id-b.id);
 data.bookings.sort((a,b)=>a.id-b.id||a.date.localeCompare(b.date)||a.from.localeCompare(b.from));
 return data
}
// A header and its pages must be from the same revision, including empty books.
async function loadParts(db           ,head     ,lane        ,actor        )                       {
 const scoped=lane!==undefined;
 const query='SELECT p.lane,p.period,p.body FROM schools s LEFT JOIN roll_parts p ON s.id=p.school'+(scoped?' AND p.lane=?':'')+
  ' WHERE s.id=? AND s.rev=?'+(actor?' AND s.active=1 AND EXISTS(SELECT 1 FROM members WHERE school=s.id AND uid=? AND stamp=?)':'');
 const values=[...(scoped?[lane]:[]),head.id,head.rev,...(actor?[actor.uid,actor.stamp]:[])];
 const {results,meta}=await db.prepare(query).bind(...values).all                                              ();
 if(!results.length)return null;
 const raw=new Map               (),stored=new Map               ();
 for(const v of results)if(v.body!==null){
  const key=partKey(v.lane,v.period);
  stored.set(key,v.body);
  raw.set(key,await unpack(key,v.body))
 }
 return {raw,stored,lane,size:meta?.size_after,data:join(head.book,raw)}
}
async function fullBook(db           ,id       ,actor       ){
 const head=await db.prepare('SELECT id,rev,book,retained_from,packed_bytes,last_edit FROM schools WHERE id=? AND active=1').bind(id).first      ();
 return head?(await loadParts(db,head,undefined,actor))?.data:undefined
}
                                                                             
const MAX_SECTION=maxPage;
function usage(size       ){
 return Math.min(100,Math.round(size*1000/1_000_000_000)/10)
}
// CAS on the school revision is always the first statement. Later statements are
// additionally guarded by a fresh, server-only nonce. A stale writer changes
// zero rows. Any SQL error rolls back the complete D1 batch including the header.
async function persist(db           ,head     ,old         ,data     ,options            ){
 const {actor,edit,now,cutoff}=options;
 if(old.lane!==undefined&&old.lane!==edit?.lane)throw Error('wrong scope');
 const cut=boundary(now);
 const {header,raw}=split(data,cut);
 const token=crypto.randomUUID();
 const headersize=bytes(header);
 if(headersize>MAX_SECTION)throw new SectionTooLarge();
 const tasks                      =[];
 let weight=old.lane===undefined?headersize:head.packed_bytes+headersize-bytes(head.book);
 for(const [k,plain] of raw){
  const [index,period]=k.split('/');
  if(old.lane!==undefined&&+index!==old.lane)throw Error('lane changed');
  const previous=old.stored.get(k);
  const cold=!!period&&period<=cut.slice(0,7);
  if(bytes(plain)>MAX_SECTION)throw new SectionTooLarge();
  const same=previous!==undefined&&old.raw.get(k)===plain;
  const v=cold?(same&&previous.startsWith('[')?previous:await pack(k,plain)):plain;
  if(previous===v){if(old.lane===undefined)weight+=bytes(v);continue}
  const count=bytes(v);
  if(count>MAX_SECTION)throw new SectionTooLarge();
  weight+=count-(old.lane===undefined?0:bytes(previous||''));
  tasks.push(db.prepare('INSERT INTO roll_parts(school,lane,period,body) SELECT id,?,?,? FROM schools WHERE id=? AND change_token=? ON CONFLICT(school,lane,period) DO UPDATE SET body=excluded.body')
   .bind(+index,period,v,head.id,token));
 }
 for(const [k,v] of old.stored)if(!raw.has(k)){
  if(old.lane!==undefined)weight-=bytes(v);
  const [index,period]=k.split('/');
  tasks.push(db.prepare('DELETE FROM roll_parts WHERE school=? AND lane=? AND period=? AND EXISTS(SELECT 1 FROM schools WHERE id=? AND change_token=?)').bind(head.id,+index,period,head.id,token))
 }
 const update=db.prepare('UPDATE schools SET book=?,rev=rev+1,updated=?,retained_from=?,change_token=?,last_edit=?,packed_bytes=? WHERE id=? AND rev=? AND retained_from=?'+
  (actor?' AND active=1 AND EXISTS(SELECT 1 FROM members WHERE school=? AND uid=? AND stamp=?)':''))
  .bind(header,now,cutoff||head.retained_from,token,edit?JSON.stringify(edit):null,weight,head.id,head.rev,head.retained_from,...(actor?[head.id,actor.uid,actor.stamp]:[]));
 if(actor)tasks.push(db.prepare('INSERT OR IGNORE INTO onda_book_written(school) SELECT id FROM schools WHERE id=? AND change_token=?').bind(head.id,token));
 const result=await db.batch([update,...tasks]);
 if(result[0]?.meta?.changes!==1)return null;
 return {weight,size:result.at(-1)?.meta?.size_after,sections:tasks.length}
}

return {SectionTooLarge,bytes,laneFor,split,join,loadParts,fullBook,usage,persist};
})();
// lib/official-holidays.ts
const part5=(()=>{
                                        
                                                                                         
                          
const hour=3600000;
const endpoint='https://apis.data.go.kr/B090041/openapi/service/SpcdeInfoService/getRestDeInfo';
const retryAfter=6*hour, refreshAfter=24*hour;
const tables=new WeakMap                             ();
const entities                      ={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"};
const decode=(s       )=>s.replace(/&(amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);/gi,(whole       ,key       )=>{
 if(entities[key])return entities[key];
 const n=key.startsWith('#x')?parseInt(key.slice(2),16):Number(key.slice(1));
 return key.startsWith('#')&&n>0&&n<=0x10ffff?String.fromCodePoint(n):whole
});
const tag=(s       ,name       )=>s.match(new RegExp('<'+name+'>([\\s\\S]*?)</'+name+'>','i'))?.[1]?.trim()||'';

function parseHolidayMonth(xml       ,year       ,month       )          {
 if(xml.length>200000||!/^<\?xml|^\s*<response[\s>]/i.test(xml.trimStart())||!/<response[\s>]/i.test(xml)||/<!DOCTYPE/i.test(xml))throw Error('invalid response');
 if(!['00','0','0000'].includes(tag(xml,'resultCode')))throw Error('upstream error');
 const total=tag(xml,'totalCount');
 if(!/^\d{1,3}$/.test(total))throw Error('missing row count');
 const items=[...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)];
 if(items.length!==Number(total))throw Error('incomplete month');
 const prefix=String(year)+String(month).padStart(2,'0');
 return items.flatMap(([,item])=>{
  if(tag(item,'isHoliday')!=='Y')return [];
  const raw=tag(item,'locdate'),label=decode(tag(item,'dateName')).trim();
  if(!/^\d{8}$/.test(raw)||!raw.startsWith(prefix)||!label||label.length>60||/[<>\x00-\x1f]/.test(label))throw Error('unexpected holiday');
  const date=[raw.slice(0,4),raw.slice(4,6),raw.slice(6)].join('-');
  const valid=new Date(date+'T00:00:00Z');
  if(!Number.isFinite(+valid)||valid.toISOString().slice(0,10)!==date)throw Error('invalid date');
  // Recurring Sundays are not named public holidays for this schedule.
  return /^(일요일|토요일|주말)$/.test(label)?[]:[{date,label}]
 })
}
async function fetchOfficialYear(year       ,key       ,request        =fetch)                        {
 const results            =[];
 for(let base=1;base<=12;base+=4){
  results.push(...await Promise.all(Array.from({length:4},(_,i)=>base+i).map(async month=>{
   const url=new URL(endpoint);
   url.search=new URLSearchParams({ServiceKey:key,solYear:String(year),solMonth:String(month).padStart(2,'0'),numOfRows:'100',pageNo:'1'}).toString();
   // Never follow a redirect carrying a service key. Workers accept manual
   // redirect handling and the non-2xx check below rejects every redirect.
   const result=await request(url,{signal:AbortSignal.timeout(3000),redirect:'manual',headers:{accept:'application/xml,text/xml'}});
   if(!result.ok)throw Error('upstream unavailable');
   return parseHolidayMonth(await result.text(),year,month)
  })))
 }
 const names=new Map                    ();
 for(const {date,label} of results.flat()){
  if(!names.has(date))names.set(date,new Set());
  names.get(date) .add(label)
 }
 // Don't turn a partial or not-yet-published future year into a closure calendar.
 const fixed=['01-01','03-01','05-05','06-06','08-15','10-03','10-09','12-25'];
 const labels=[...names.values()].flatMap(x=>[...x]);
 if(!fixed.every(d=>names.has(year+'-'+d))||!labels.some(x=>/설날|설연휴|설 연휴/.test(x))||!labels.some(x=>/추석/.test(x)))return null;
 return [...names].sort(([a],[b])=>a.localeCompare(b)).map(([date,ds])=>({date,label:[...ds].join(' · ').slice(0,120)}))
}
function prepareCache(db           ){
 let promise=tables.get(db);
 if(!promise){
  // Both independent SQLite adapters return synchronously. Defer setup so
  // asynchronous adapters and synchronous failures share the same retry path.
  promise=Promise.resolve().then(()=>
   db.prepare("CREATE TABLE IF NOT EXISTS official_holiday_cache (year INTEGER PRIMARY KEY, payload TEXT NOT NULL DEFAULT '[]', updated INTEGER NOT NULL DEFAULT 0, next_check INTEGER NOT NULL DEFAULT 0, state TEXT NOT NULL DEFAULT 'waiting')").run()
  ).catch(err=>{tables.delete(db);throw err});
  tables.set(db,promise)
 }
 return promise
}
function result(row         ){
 return {status:row.updated?'ready':row.state,holidays:JSON.parse(row.payload)             ,checkedAt:row.updated||null,stale:!!row.updated&&row.state!=='ok'}
}
async function officialHolidayYear(db           ,year       ,secret        ,{request=fetch,now=Date.now}                                    ={}){
 const stamp=now(), current=new Date(stamp+9*hour).getUTCFullYear(),raw=secret?.trim();
 if(!raw)return {status:'not_configured',holidays:[]};
 if(year>current+1)return {status:'waiting',holidays:[]};
 let key=raw;
 if(raw.includes('%'))try{key=decodeURIComponent(raw)}catch{return {status:'unavailable',holidays:[]}}
 await prepareCache(db);
 const read=()=>db.prepare('SELECT * FROM official_holiday_cache WHERE year=?').bind(year).first          ();
 let row=await read();
 if(row&&row.next_check>stamp)return result(row);
 // Claim the refresh for the entire deployment, not once per teacher or cloud region.
 await db.prepare('INSERT OR IGNORE INTO official_holiday_cache(year) VALUES(?)').bind(year).run();
 const lock=await db.prepare("UPDATE official_holiday_cache SET next_check=? WHERE year=? AND next_check<=?").bind(stamp+45000,year,stamp).run();
 if(!lock.meta.changes){row=await read();return row?result(row):{status:'waiting',holidays:[]}}
 try{
  const holidays=await fetchOfficialYear(year,key,request);
  if(holidays){
   await db.prepare("UPDATE official_holiday_cache SET payload=?,updated=?,next_check=?,state='ok' WHERE year=?").bind(JSON.stringify(holidays),now(),now()+refreshAfter,year).run()
  }else{
   await db.prepare("UPDATE official_holiday_cache SET next_check=?,state='waiting' WHERE year=?").bind(now()+retryAfter,year).run()
  }
 }catch{
  // Keep the last complete response and never log a request URL containing the service key.
  await db.prepare("UPDATE official_holiday_cache SET next_check=?,state='unavailable' WHERE year=?").bind(now()+retryAfter,year).run()
 }
 row=await read();
 return row?result(row):{status:'unavailable',holidays:[]}
}

// Use only complete calendars already obtained by the normal calendar UI.
// A schedule edit must never contact an external API or persist calendar data in a book.
async function cachedHolidayDays(db           ){
 const present=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='official_holiday_cache'").first();
 if(!present)return new Set        ();
 const years=await db.prepare('SELECT payload FROM official_holiday_cache WHERE year>=2028 AND updated>0').all                  ();
 return new Set(years.results.flatMap(row=>(JSON.parse(row.payload)             ).map(h=>h.date)))
}

return {parseHolidayMonth,fetchOfficialYear,officialHolidayYear,cachedHolidayDays};
})();
// lib/holiday-baseline.ts
const part6=(()=>{
// Published annual lists used by the rollbook for 2026 and 2027.
const holidayBaseline                                 ={
 2026:[
  ['01-01','새해 첫날'],['02-16','설 연휴'],['02-17','설날'],['02-18','설 연휴'],
  ['03-01','3·1절'],['03-02','3·1절 대체공휴일'],
  ['05-01','노동절'],['05-05','어린이날'],['05-24','부처님오신날'],['05-25','부처님오신날 대체공휴일'],
  ['06-03','전국동시지방선거일'],['06-06','현충일'],['07-17','제헌절'],
  ['08-15','광복절'],['08-17','광복절 대체공휴일'],
  ['09-24','추석 연휴'],['09-25','추석'],['09-26','추석 연휴'],
  ['10-03','개천절'],['10-05','개천절 대체공휴일'],['10-09','한글날'],['12-25','성탄절']
 ],
 2027:[
  ['01-01','새해 첫날'],['02-06','설 연휴'],['02-07','설날'],['02-08','설 연휴'],['02-09','설날 대체공휴일'],
  ['03-01','3·1절'],
  ['05-01','노동절'],['05-03','노동절 대체공휴일'],['05-05','어린이날'],['05-13','부처님오신날'],
  ['06-06','현충일'],['07-17','제헌절'],['07-19','제헌절 대체공휴일'],
  ['08-15','광복절'],['08-16','광복절 대체공휴일'],['09-14','추석 연휴'],['09-15','추석'],['09-16','추석 연휴'],
  ['10-03','개천절'],['10-04','개천절 대체공휴일'],['10-09','한글날'],['10-11','한글날 대체공휴일'],
  ['12-25','성탄절'],['12-27','성탄절 대체공휴일']
 ]
};
return {holidayBaseline};
})();
// lib/parent-share.ts
const part7=(()=>{
const {holidayBaseline}=part6;
const {officialHolidayYear}=part5;

                                     
                                                                                                                                     
                                                        
                                             
                                                                   
const dayMs=86400000;
const setup=new WeakMap                             ();
const TOKEN=/^[A-Za-z0-9_-]{43}$/;
const publicCalendarHeaders={
 'Cache-Control':'private, no-store, max-age=0','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow, noarchive'
};
function table(db           ){
 let pending=setup.get(db);
 if(!pending){
  pending=Promise.resolve().then(()=>db.prepare('CREATE TABLE IF NOT EXISTS parent_calendar_shares (digest TEXT PRIMARY KEY, id TEXT NOT NULL UNIQUE, school TEXT NOT NULL, subject_key TEXT NOT NULL, year INTEGER NOT NULL, label TEXT NOT NULL, snapshot TEXT NOT NULL, expires INTEGER NOT NULL, UNIQUE(school,subject_key,year))').bind().run()).catch(e=>{setup.delete(db);throw e});
  setup.set(db,pending)
 }
 return pending
}
async function hash(s       ){
 const data=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));
 return Array.from(new Uint8Array(data),n=>n.toString(16).padStart(2,'0')).join('')
}
function annualSnapshot(year       ,rows              ,bookings                  ,closures               ,holidays                ,openDays         ,holidayPending=false)         {
 const active=rows.filter(r=>!r.withdrawn),ids=new Set(active.map(r=>r.id)),yearText=String(year);
 const opened=new Set(openDays),holiday=new Set(holidays.map(x=>x.date).filter(d=>!opened.has(d)));
 const makeup=new Set(bookings.filter(x=>ids.has(x.id)&&x.date.startsWith(yearText+'-')).map(x=>x.date));
 const days           =[];
 const end=Date.UTC(year+1,0,1);
 for(let t=Date.UTC(year,0,1);t<end;t+=dayMs){
  const dt=new Date(t),d=dt.toISOString().slice(0,10),w=dt.getUTCDay();
  const matches=active.filter(r=>r.start<=d&&(!r.end||d<r.end)&&r.w===w);
  const closed=matches.filter(r=>holiday.has(d)||closures.some(c=>c.start<=d&&d<=c.end&&(c.sub===undefined||r.sub===c.sub)));
  const flags=(matches.some(r=>!closed.includes(r)&&!r.skipped?.has(d))?1:0)|(closed.length?2:0)|(makeup.has(d)?4:0);
  if(flags)days.push([dt.getUTCMonth()+1,dt.getUTCDate(),flags])
 }
 return {year,days,holidayPending}
}
async function shareHolidays(db           ,year       ,secret        ){
 if(year<2028)return {holidays:(holidayBaseline[year]||[]).map(([d,label])=>({date:year+'-'+d,label})),pending:!holidayBaseline[year]};
 const result=await officialHolidayYear(db,year,secret);
 return {holidays:result.holidays,pending:result.status!=='ready'||('stale' in result&&result.stale===true)}
}
async function issueParentShare(db           ,school       ,key       ,label       ,snapshot         ){
 const raw=crypto.getRandomValues(new Uint8Array(32));
 const token=btoa(String.fromCharCode(...raw)).replace(/=+$/,'').replaceAll('+','-').replaceAll('/','_');
 const digest=await hash(token),id=crypto.randomUUID();
 const stamp=Date.now(),expires=Math.max(Date.UTC(snapshot.year+1,0,1)-9*3600000+30*dayMs,stamp+30*dayMs);
 await table(db);
 await db.prepare('DELETE FROM parent_calendar_shares WHERE school=? AND expires<=?').bind(school,stamp).run();
 await db.prepare('INSERT INTO parent_calendar_shares(digest,id,school,subject_key,year,label,snapshot,expires) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(school,subject_key,year) DO UPDATE SET digest=excluded.digest,id=excluded.id,label=excluded.label,snapshot=excluded.snapshot,expires=excluded.expires')
  .bind(digest,id,school,key,snapshot.year,label,JSON.stringify(snapshot),expires).run();
 return {id,token,expires}
}
async function inspectParentShares(db           ,school       ){
 // A read-only dashboard check must not initialise the sharing table.
 if(!await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='parent_calendar_shares'").bind().first())return [];
 const q=await db.prepare('SELECT id,year,label,expires,subject_key,snapshot FROM parent_calendar_shares WHERE school=? AND expires>? ORDER BY year DESC,label')
  .bind(school,Date.now()).all                                                                                        ();
 return q.results
}
async function listParentShares(db           ,school       ){
 await table(db);
 return (await db.prepare('SELECT id,year,label,expires FROM parent_calendar_shares WHERE school=? AND expires>? ORDER BY year DESC,label').bind(school,Date.now()).all()).results
}
async function revokeParentShare(db           ,school       ,id       ){
 await table(db);
 await db.prepare('DELETE FROM parent_calendar_shares WHERE school=? AND id=?').bind(school,id).run()
}
// An issued calendar is a snapshot. Moving the book boundary alone would
// otherwise leave older dates in a still-valid shared calendar.
function trimCalendar(snapshot         ,from       ){
 const boundary=+from.slice(5,7)*100 + +from.slice(8);
 const year=+from.slice(0,4);
 if(snapshot.year<=year)snapshot.days=snapshot.days.filter(([m,d])=>snapshot.year===year&&m*100+d>=boundary);
 return snapshot
}
async function expireCalendarDays(db           ,school       ,from       ){
 if(!await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='parent_calendar_shares'").bind().first())return;
 const year=+from.slice(0,4);
 await db.prepare('DELETE FROM parent_calendar_shares WHERE school=? AND (year<? OR expires<=?)').bind(school,year,Date.now()).run();
 const shares=await db.prepare('SELECT id,snapshot FROM parent_calendar_shares WHERE school=? AND year=?').bind(school,year).all                             ();
 const changes                      =[];
 for(const share of shares.results){
  const next=JSON.stringify(trimCalendar(JSON.parse(share.snapshot),from));
  if(next!==share.snapshot)changes.push(db.prepare('UPDATE parent_calendar_shares SET snapshot=? WHERE school=? AND id=? AND snapshot=?').bind(next,school,share.id,share.snapshot))
 }
 if(changes.length)await db.batch(changes)
}
async function readParentShare(db           ,token       ){
 if(!TOKEN.test(token))return null;
 await table(db);
 const row=await db.prepare('SELECT c.snapshot FROM parent_calendar_shares c JOIN schools s ON s.id=c.school WHERE c.digest=? AND c.expires>? AND s.active=1')
  .bind(await hash(token),Date.now()).first                   ();
 return row?JSON.parse(row.snapshot)            :null
}

return {publicCalendarHeaders,annualSnapshot,shareHolidays,issueParentShare,inspectParentShares,listParentShares,revokeParentShare,trimCalendar,expireCalendarDays,readParentShare};
})();
// lib/retention.ts
const part8=(()=>{
const {loadParts, persist,}=part4;
                                        
const {expireCalendarDays}=part7;

                            
                                             
const dayMs=86400000;
const dateText=(stamp       )=>new Date(stamp).toISOString().slice(0,10);
const shift=(date       ,n       )=>dateText(Date.parse(date)+n*dayMs);
const weekday=(day       )=>new Date(day).getUTCDay();
const firstOn=(day       ,w       )=>shift(day,(7+w-weekday(day))%7);
const later=(a       ,b       )=>a>b?a:b;

// Keep the anniversary day. A Feb 29 anniversary in a non-leap year
// uses the last day of February. Only the server clock drives expiry.
function retentionStart(stamp=Date.now()){
 const today=new Date(stamp+9*3600000);
 const y=today.getUTCFullYear()-2,m=today.getUTCMonth();
 return dateText(Date.UTC(y,m,Math.min(today.getUTCDate(),new Date(Date.UTC(y,m+1,0)).getUTCDate())))
}

function trimDates(map                                 ,from       ,exceptions             ){
 if(map)for(const d of Object.keys(map))if(d.slice(0,10)<from&&!exceptions?.has(d))delete map[d]
}

// A video can use a different weekday from its carrier row and continue
// independently of the classroom enrollment. Test the actual lesson date.
function nextVideoBase(r    ,a     ,from       ){
 const move=a.move||0,w=(r.w+move+7)%7;
 if(w===6||a.start==null)return;
 const min=later(later(shift(r.start,move),from),a.from||'');
 let d=a.date||firstOn(min,w);
 if(d<min||weekday(d)!==w)return;
 if(a.skip?.length){
  const skip=new Set(a.skip);
  while(skip.has(d)){if(a.date)return;d=shift(d,7)}
 }
 const base=shift(d,-move);
 if((!a.independent&&r.end&&base>=r.end)||(a.until&&d>=a.until))return;
 return base
}

// Move the timetable baseline, carrying the last regular time forward.
// An individual time exception on the boundary must not become the new default.
function rebase(r    ,start       ){
 if(start<=r.start)return;
 const current=Object.keys(r.times).filter(d=>d<=start).sort().at(-1);
 if(!current)throw new Error('Missing recurring class time');
 r.times[start]=r.times[current];
 trimDates(r.times,start);
 r.start=start
}

function keepRow(r    ,from       ,pinned             ){
 // A retained makeup is keyed to its original absence. Keep just that
 // dependency until the makeup itself ages out, even on a withdrawn row.
 trimDates(r.marks,from,pinned);
 trimDates(r.special,from);
 for(const map of [r.videoMarks,r.notes,r.memoLog,r.handled])trimDates(map,from);
 if(r.alerts)r.alerts=r.alerts.filter(a=>{
  if(a.date&&a.date<from||a.until&&a.until<=from)return false;
  if(a.skip)a.skip=a.skip.filter(d=>d>=from);
  return true
 });
 // Never drop or recalculate a recent enrollment just because a change
 // or cancellation left it with no remaining scheduled occurrences.
 if(r.start>=from)return true;
 const anchors=[...(pinned||[])];
 if(r.withdrawn){
  anchors.push(...Object.keys(r.marks));
 }else if(r.camp){
  r.camp.dates=r.camp.dates.filter(d=>d>=from||pinned?.has(d));
  if(!r.camp.dates.length)return false;
  anchors.push(r.camp.dates[0]);
  r.w=weekday(r.camp.dates[0]);
 }else{
  const first=firstOn(later(from,r.start),r.w);
  const regular=!r.once&&(!r.end||first<r.end);
  if(regular)anchors.push(first);
  if(r.alerts)r.alerts=r.alerts.filter(a=>{
   if(a.kind!=='video')return regular;
   const base=nextVideoBase(r,a,from);
   if(!base)return false;
   if(!a.date&&a.move&&a.move<0&&shift(r.start,a.move)<from&&(!a.from||a.from<from))a.from=from;
   anchors.push(base);
   return true
  });
  // Even if a lesson was later cancelled, keep unexpired recorded attendance.
  if(!anchors.length&&(Object.keys(r.videoMarks||{}).length||Object.keys(r.marks).length))anchors.push(first);
 }
 if(!anchors.length)return false;
 rebase(r,anchors.sort()[0]);
 return true
}

// This mutates only a private copy obtained from the school's current revision.
function trimBook(b     ,from       ){
 const pinned=new Map                    ();
 b.bookings=b.bookings.filter(k=>k.date>=from);
 for(const k of b.bookings){
  if(k.from>=from)continue;
  if(!pinned.has(k.id))pinned.set(k.id,new Set());
  pinned.get(k.id) .add(k.from)
 }
 b.db=b.db.filter(r=>keepRow(r,from,pinned.get(r.id)));
 const ids=new Set(b.db.map(r=>r.id));
 if(b.bookings.some(k=>!ids.has(k.id)))throw new Error('Retained makeup lost its class');
 if(b.pastCourses){
  b.pastCourses=b.pastCourses.filter(a=>a.day>=from);
  for(const a of b.pastCourses){
   a.bookings=a.bookings.filter(k=>k.date>=from);
   for(const r of a.rows){
    const pinned=new Set(a.bookings.filter(k=>k.id===r.id).map(k=>k.from));
    trimDates(r.marks,from,pinned);
    for(const m of [r.notes,r.memoLog,r.videoMarks,r.handled,r.special])trimDates(m,from);
    if(r.alerts)r.alerts=r.alerts.filter(x=>(!x.date||x.date>=from)&&(!x.until||x.until>from))
   }
  }
 }
 if(b.originals)for(const a of b.originals){
  if(a.asOf<from)for(const e of a.entries)if(!b.db.some(x=>x.id===e.id&&x.sub===a.sub&&!x.withdrawn&&(!x.end||x.end>=from))){
   e.name='보관 기간 만료';delete e.tag
  }
 }
 if(b.roomPlans){
  const prior=new Map               ();
  for(const x of b.roomPlans)if(!x.draft&&!x.once&&x.from<from&&x.from>(prior.get(x.sub)||''))prior.set(x.sub,x.from);
  b.roomPlans=b.roomPlans.filter(x=>x.from>=from||!x.once&&!x.draft&&prior.get(x.sub)===x.from);
  for(const x of b.roomPlans){
   for(const d of x.days)d.seats=d.seats.filter(([id])=>ids.has(id));
   x.moves=x.moves.filter(m=>ids.has(m.id))
  }
 }
 if(b.separateStudents){
  const identities=new Set(b.db.map(r=>r.studentKey));
  b.separateStudents=b.separateStudents.filter(([x,y])=>identities.has(x)&&identities.has(y));
  if(!b.separateStudents.length)delete b.separateStudents
 }
 if(b.enrollmentEvents)b.enrollmentEvents=b.enrollmentEvents.filter(e=>e.day>=from);
 if(b.lessonUpdates)b.lessonUpdates=b.lessonUpdates.filter(e=>ids.has(e.id)&&e.date>=from);
 if(b.holidayOpenDays)b.holidayOpenDays=b.holidayOpenDays.filter(d=>d>=from);
 if(b.closures)b.closures=b.closures.filter(c=>c.end>=from);
 if(b.camps){
  const assigned=new Set(b.db.map(r=>r.camp?.key));
  const midnight=Date.parse(from)-9*3600000;
  b.camps=b.camps.filter(c=>{
   if(!assigned.has(c.id)&&(c.to<from||c.ended&&c.ended<=from))return false;
   if(c.from<from&&c.to>=from&&(!c.ended||c.ended>from))c.from=from;
   c.changes=c.changes.filter(e=>e.ts>=midnight);
   return true
  })
 }
 return b
}

async function retainSchool(db           ,s       ,from       ){
 if(s.retained_from>=from)return true;
 const snapshot=await loadParts(db,s);
 if(!snapshot)return false;
 const data=trimBook(snapshot.data,from);
 await expireCalendarDays(db,s.id,from);
 return !!await persist(db,s,snapshot,data,{now:Date.now(),cutoff:from})
}

// Run on the server even for schools with no activity. No caller can provide
// a school, a cutoff, or data. Keep each Worker invocation bounded.
async function cleanDueSchools(db           ){
 const from=retentionStart();
 await db.prepare('DELETE FROM schedule_reviews WHERE updated<?').bind(Date.parse(from+'T00:00:00+09:00')).run();
 const due=await db.prepare('SELECT id FROM schools WHERE retained_from<? ORDER BY retained_from,id LIMIT 8').bind(from).all             ();
 for(const {id} of due.results){
  const school=await db.prepare('SELECT id,rev,book,retained_from,packed_bytes,last_edit FROM schools WHERE id=? AND retained_from<?').bind(id,from).first        ();
  if(school)try{await retainSchool(db,school,from)}catch{console.error('Rollbook retention incomplete; will retry')}
 }
}

async function retentionStatus(db           ){
 const from=retentionStart();
 const pending=await db.prepare('SELECT 1 FROM schools WHERE retained_from<? LIMIT 1').bind(from).first();
 return {from,ready:!pending}
}

return {retentionStart,trimBook,retainSchool,cleanDueSchools,retentionStatus};
})();
// lib/register.ts
const part9=(()=>{
const {messageRequest}=part1;
const {reviewRequest}=part2;
const {loadParts, fullBook, laneFor, persist, usage, SectionTooLarge}=part4;
                                             
const {z}=ZOD;
const {officialHolidayYear,cachedHolidayDays}=part5;
const {holidayBaseline}=part6;
const {annualSnapshot,issueParentShare,listParentShares,inspectParentShares,revokeParentShare,shareHolidays,trimCalendar}=part7;
const {retainSchool,retentionStart,trimBook}=part8;

                                                                                                                
                                                                                                       
                                         
                                                       
                                                                                                                            
                                                                                                                                                                                                                                                                                                                                                                                                                                    
const uuid=()=>crypto.randomUUID();
const rooms=['영어 랩실','수학','리드인','기타']         ;
function empty()     {return {db:[],settings:rooms.map(name=>({name,limit:0,duration:name===rooms[0]?50:60,open:780,close:1140})),bookings:[]}}
const integer=(lo       ,hi       )=>z.number().int().min(lo).max(hi);
const id=integer(1,2147483647),minute=integer(0,1439),duration=integer(1,720),subject=integer(0,30);
const subjectMask=integer(1,0x7fffffff);
const catalogChange=z.discriminatedUnion('kind',[
 z.object({kind:z.literal('add'),name:z.string().max(80)}).strict(),
 z.object({kind:z.literal('rename'),sub:subject,name:z.string().max(80)}).strict(),
 z.object({kind:z.literal('remove'),sub:subject}).strict(),
 z.object({kind:z.literal('restore'),sub:subject}).strict()
]);
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s=>{const t=Date.parse(s);return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s&&s>='1900-01-01'&&s<'2201-01-01'});
const line=z.string().trim().min(1).max(60);
const closure=z.object({start:date,end:date,label:line,sub:subject.optional()}).strict().refine(r=>r.end>=r.start);
const closures=z.array(closure).max(1000);
const holidayOpenDays=z.array(date).max(1000).refine(ds=>new Set(ds).size===ds.length);
                                     
const coord=z.object({c:integer(0,9),y:integer(0,1000),h:integer(1,10)}).strict();
const key=z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/);
const rule=z.object({id:key,kind:z.enum(['check','video','task']),start:minute.nullish(),offset:integer(-720,720),text:z.string().max(500),sound:z.boolean(),date:date.nullish(),from:date.optional(),until:date.optional(),skip:z.array(date).max(200).optional(),noNotify:z.literal(true).optional(),move:integer(-6,6).optional(),independent:z.literal(true).optional()}).strict();
const campDays=z.array(integer(0,6)).min(1).max(7).refine(a=>new Set(a).size===a.length);
const campDuration=integer(1,1440);
const campSlot=z.object({days:campDays,start:minute,length:campDuration,limit:integer(0,500)}).strict();
const campInfo=z.object({
 title:line,teacher:z.string().trim().max(30),sub:subject,from:date,to:date,
 slots:z.array(campSlot).min(1).max(20),makeup:z.enum(['none','period','open'])
}).strict();
                                                                                                                               
const campEntry=z.object({
 key:z.string().uuid(),slot:integer(0,19),dates:z.array(date).min(1).max(366),
 mode:z.enum(['keep','skip','move']),time:minute.optional(),guest:z.literal(true).optional()
}).strict();
const campMember=z.union([
 z.object({id}).strict(),
 z.object({name:line.max(20),tag:line.max(16).optional()}).strict()
]);
const campCommand=z.discriminatedUnion('kind',[
 z.object({kind:z.literal('create'),info:campInfo}).strict(),
 z.object({kind:z.literal('correct'),key:z.string().uuid(),title:line,teacher:z.string().trim().max(30),sub:subject}).strict(),
 z.object({kind:z.literal('limit'),key:z.string().uuid(),slot:integer(0,19),limit:integer(0,500)}).strict(),
 z.object({kind:z.literal('assign'),key:z.string().uuid(),slot:integer(0,19),from:date,to:date,days:campDays,
  members:z.array(campMember).min(1).max(200),mode:z.enum(['keep','skip','move']),time:minute.optional()}).strict(),
 z.object({kind:z.literal('leave'),key:z.string().uuid(),id,from:date}).strict(),
 z.object({kind:z.literal('end'),key:z.string().uuid(),from:date}).strict(),
 z.object({kind:z.literal('delete'),key:z.string().uuid()}).strict()
]);
const row=z.object({
 camp:campEntry.optional(),
 id,name:line,tag:z.string().trim().min(1).max(16).optional(),sub:subject,w:integer(0,6),duration:campDuration,once:z.boolean().optional(),start:date,end:date.nullish(),
 times:z.record(date,minute),special:z.record(date,minute),marks:z.record(date,z.enum(['p','x','o','n'])),
 videoMarks:z.record(date,z.enum(['p','x'])).optional(),
 countDay:integer(1,31).optional(),studentKey:z.string().uuid().optional(),family:z.string().max(160).optional(),tint:integer(0,5).optional(),
 alerts:z.array(rule).max(200).optional(),handled:z.record(z.string().regex(/^[0-9]{4}-[0-9]{2}-[0-9]{2}_[a-zA-Z0-9_-]+$/),z.union([integer(0,1450),z.literal("done")])).optional(),
 notes:z.record(date,z.string().trim().min(1).max(350)).optional(),
 memoLog:z.record(date,z.object({raw:z.string().max(350),ts:integer(0,Number.MAX_SAFE_INTEGER)}).strict()).optional(),
 source:coord.extend({cells:z.array(coord).min(1).max(12)}).optional(),
 withdrawn:z.literal(true).optional(),estimated:z.boolean().optional(),provisional:z.boolean().optional(),unknown:z.boolean().optional()
}).strict();
const booking=z.object({id,from:date,date,start:minute,name:line,sub:subject,length:campDuration}).strict();
const room=z.object({name:line.max(20),limit:integer(0,500),duration,open:minute,close:integer(1,1440)}).strict();
                                                                                                 
const entry=z.object({row,bookings:z.array(booking)}).strict()
 .refine(e=>!!e.row.camp||e.row.duration<=720&&e.bookings.every(k=>k.length<=720));
const change=z.object({id,before:entry.nullable(),after:entry.nullable()}).strict();
const roomChange=z.object({sub:subject,before:room,after:room}).strict();
const roomChoiceList=z.array(z.object({w:integer(0,6),room:key.nullable(),version:z.string().uuid().optional()}).strict()).max(7);
const delta=z.object({rows:z.array(change).max(4000),rooms:z.array(roomChange).max(31),closures:z.object({before:closures,after:closures}).strict().optional(),holidayOpenDays:z.object({before:holidayOpenDays,after:holidayOpenDays}).strict().optional(),initial:z.boolean().optional(),roomChoices:roomChoiceList.optional(),enroll:z.object({group:z.string().max(160),link:id.nullable(),roomChoices:roomChoiceList.optional()}).strict().optional()}).strict();
const ident=z.string().uuid();

// An assignment references the stable lesson, never a student name or an account.
const classroom=z.object({key,name:line.max(30),tone:integer(0,7),limit:integer(0,500)}).strict();
const classroomDay=z.object({w:integer(0,6),rooms:z.array(classroom).max(100),seats:z.array(z.tuple([id,key,key])).max(10000)}).strict();
const classroomMove=z.object({id,token:key,w:integer(0,6),time:minute,was:minute,length:duration}).strict();
const classroomPlan=z.object({
 sub:subject,from:date,once:z.boolean(),days:z.array(classroomDay).length(7),
 moves:z.array(classroomMove).max(2000),draft:z.boolean(),version:ident.optional(),base:ident.optional()
}).strict().refine(p=>{
 if(!p.draft&&(p.moves.length||p.base))return false;
 if(new Set(p.days.map(x=>x.w)).size!==7||new Set(p.moves.map(m=>m.id)).size!==p.moves.length)return false;
 const seen=new Set        ();
 return p.days.every(d=>{
  const keys=new Set(d.rooms.map(x=>x.key));
  if(keys.size!==d.rooms.length||new Set(d.rooms.map(x=>x.name.normalize('NFC'))).size!==d.rooms.length)return false;
  for(const [n,k] of d.seats){if(!keys.has(k)||seen.has(n))return false;seen.add(n)}
  return true
 })
});
                                                 
const classroomChanges=z.discriminatedUnion('mode',[
 z.object({mode:z.literal('pin'),sub:subject}).strict(),
 z.object({mode:z.literal('discard'),sub:subject}).strict(),
 z.object({mode:z.enum(['draft','publish']),plan:classroomPlan}).strict()
]);
const classroomHistory=z.array(classroomPlan).max(3000).refine(plans=>new Set(plans.map(x=>x.sub+'/'+(x.draft?'draft':x.from+'/'+x.once))).size===plans.length);

// These read-only sections never enter a teacher's attendance payload or patch.
const originalGrid=z.object({
 sub:subject,title:line,asOf:date,imported:z.boolean(),
 entries:z.array(z.object({id,w:integer(0,6),name:line,tag:line.optional(),time:minute,length:campDuration,
  cells:z.array(coord).max(12).optional(),ended:z.boolean().optional(),pending:z.boolean().optional(),
  column:integer(0,100),label:line.optional()}).strict()).min(1).max(10000)
}).strict();
const originalsSchema=z.array(originalGrid).max(31).refine(x=>new Set(x.map(a=>a.sub)).size===x.length);
const pastCourse=z.object({
 key:ident,sub:subject,title:line,day:date,kept:z.boolean(),
 rows:z.array(row).min(1).max(10000),bookings:z.array(booking)
}).strict().refine(a=>a.rows.every(r=>r.sub===a.sub&&!r.camp)&&a.bookings.every(k=>k.sub===a.sub));
const pastSchema=z.array(pastCourse).max(10000).refine(x=>new Set(x.map(a=>a.key)).size===x.length);
function captureOriginal(b     ,sub       ,asOf=kstDay()){
 if(b.originals?.some(x=>x.sub===sub)||!b.settings[sub])return;
 const rows=b.db.filter(x=>x.sub===sub&&!x.camp&&!x.once&&!x.withdrawn);
 const imported=rows.some(r=>r.source);
 const layout=b.roomPlans?.filter(p=>p.sub===sub&&!p.once&&!p.draft&&p.from<=asOf).sort((a,b)=>b.from.localeCompare(a.from))[0];
 const entries=rows.filter(r=>imported?!!r.source:onDay(r,nextWeekday(asOf,r.w))).map(r=>{
  const d=layout?.days.find(x=>x.w===r.w);
  const seat=d?.seats.find(([n,,tok])=>n===r.id&&tok===roomToken(r));
  const index=seat?d .rooms.findIndex(a=>a.key===seat[1]):-1;
  const cells=r.source?.cells||(r.source?[{h:r.source.h,y:r.source.y,c:r.source.c}]:undefined);
  return {id:r.id,w:r.w,name:r.name,tag:r.tag,ended:!!r.end,pending:r.provisional,
   time:Math.max(0,at({...r,special:{}},nextWeekday(r.start>asOf?r.start:asOf,r.w))),length:r.duration,
   cells:cells?.map(c=>({h:c.h,y:c.y,c:c.c})),column:index+1,label:index>=0?d .rooms[index].name:undefined}
 });
 if(entries.length)(b.originals??=[]).push(originalGrid.parse({sub,title:b.settings[sub].name,asOf,imported,entries}))
}
function protectLater(r    ,d       ){
 if(Object.keys(r.times).some(x=>x>d&&x>kstDay()))reject(422,'이후에 예약된 등원 시간이 있어요. 예약을 확인한 뒤 해당 날짜부터 변경해 주세요.')
}
function preserveBeforePatch(b     ,before    ,after         ){
 if(before.once||before.camp||before.withdrawn)return;
 const old=before.times;
 if(after){
  if(before.end!==after.end&&after.end)protectLater(before,after.end);
  const lost=Object.keys(old).filter(d=>d>kstDay()&&after.times[d]===undefined);
  if(lost.some(d=>Object.keys({...old,...after.times}).some(a=>a<d&&old[a]!==after.times[a])||
   b.roomPlans?.some(p=>!p.draft&&!p.once&&p.sub===before.sub&&nextWeekday(p.from,before.w)===d)))
    reject(422,'예약된 시간은 지울 수 없어요. 새로고침 후 해당 날짜에서 변경해 주세요.');
  if(before.name===after.name&&before.tag===after.tag&&before.duration===after.duration&&before.w===after.w&&before.end===after.end&&eq(before.times,after.times)&&eq(before.source,after.source))return
 }
 captureOriginal(b,before.sub)
}


const common={stamp:ident};
const studentChange=z.discriminatedUnion('kind',[
 z.object({kind:z.literal('correctSubject'),sub:subject}).strict(),
 z.object({kind:z.literal('removeEnrollment')}).strict(),
 z.object({kind:z.literal('rename'),name:line.max(20),tag:z.string().trim().max(16).optional()}).strict(),
 z.object({kind:z.literal('erasePast'),key:ident,confirm:z.literal(true)}).strict(),
 z.object({kind:z.literal('withdraw'),keep:z.boolean()}).strict(),
 z.object({kind:z.literal('link'),other:id}).strict(),
 z.object({kind:z.literal('separate'),other:id}).strict(),
 z.object({kind:z.literal('unseparate'),other:id}).strict(),
 z.object({kind:z.literal('finish'),from:date,waive:z.literal(true).optional()}).strict(),
 z.object({kind:z.literal('endWeekday'),from:date}).strict(),
 z.object({kind:z.literal('countDay'),day:integer(1,31)}).strict()
]);
const memoSchedule=z.discriminatedUnion('kind',[
 z.object({kind:z.literal('week'),from:date,days:z.array(integer(0,6)).min(1).max(7),time:minute.optional(),allTime:z.literal(true).optional(),roomChoices:roomChoiceList.optional()}).strict(),
 z.object({kind:z.literal('video'),from:date,to:date,time:minute,repeat:z.boolean(),ruleId:key.optional()}).strict()
]);
const editVideoChange=z.discriminatedUnion('kind',[
 z.object({kind:z.literal('time'),time:minute}).strict(),
 z.object({kind:z.literal('cancel')}).strict()
]);
const featuresSchema=z.object({video:z.boolean(),camp:z.boolean(),mail:z.boolean()}).strict();
const startCourse=z.object({
 name:z.string().max(80),minutes:integer(1,720),rooms:z.array(z.string().max(80)).min(1).max(100)
}).strict();
const requestBody=z.discriminatedUnion("action",[
 z.object({action:z.literal("initialize"),...common,rev:integer(0,Number.MAX_SAFE_INTEGER),courses:z.array(startCourse).min(1).max(31),features:featuresSchema}).strict(),
 z.object({action:z.literal("features"),...common,rev:integer(0,Number.MAX_SAFE_INTEGER),features:featuresSchema}).strict(),
 z.object({action:z.literal("read"),rev:integer(0,Number.MAX_SAFE_INTEGER).optional(),stamp:ident.optional(),partial:z.boolean().optional()}).strict(),
 z.object({action:z.literal("classrooms"),...common,rev:integer(0,Number.MAX_SAFE_INTEGER),change:classroomChanges}).strict(),
 z.object({action:z.literal("catalog"),...common,rev:integer(0,Number.MAX_SAFE_INTEGER),change:catalogChange}).strict(),
 z.object({action:z.literal("camp"),...common,rev:integer(0,Number.MAX_SAFE_INTEGER),confirm:z.boolean(),change:campCommand}).strict(),
 z.object({action:z.literal("save"),...common,delta,clientRev:integer(0,Number.MAX_SAFE_INTEGER).optional()}).strict(),
 z.object({action:z.literal("student"),...common,rev:integer(0,Number.MAX_SAFE_INTEGER),id,change:studentChange}).strict(),
 z.object({action:z.literal("memoSchedule"),...common,rev:integer(0,Number.MAX_SAFE_INTEGER),id,confirm:z.boolean(),change:memoSchedule}).strict(),
 z.object({action:z.literal("assignVideo"),...common,rev:integer(0,Number.MAX_SAFE_INTEGER),id,day:date,time:minute,repeat:z.boolean()}).strict(),
 z.object({action:z.literal("editVideo"),...common,rev:integer(0,Number.MAX_SAFE_INTEGER),id,ruleId:key,day:date,repeat:z.boolean(),change:editVideoChange}).strict(),
 z.object({action:z.literal("team"),...common}).strict(),
 z.object({action:z.literal("assign"),...common,target:ident,prior:ident,mask:subjectMask}).strict(),
 z.object({action:z.literal("remove"),...common,target:ident,prior:ident}).strict(),
]);
class Notice extends Error{status       ;constructor(status       ,text       ){super(text);this.status=status}}
function reject(status       ,text       )      {throw new Notice(status,text)}
function deny()      {return reject(403,"이 계정에는 권한이 없어요. 원장님께 아이디와 담당 과목을 확인해 주세요.")}
function conflict()      {return reject(409,"같은 기록이 다른 기기에서 바뀌었어요. 최신 내용을 확인하고 다시 선택해 주세요.")}
function invalid()      {return reject(422,"입력한 기록을 확인해 주세요. 변경 내용은 저장되지 않았어요.")}
const owns=(p       )=>p.role==="director";

const allowed=(p       ,s       )=>!!(p.mask&(1<<s));
// Subject indices are stable. Retiring a subject never renumbers a class
// or reuses a teacher's permission bit for a different subject.
function activeMask(b     ){
 return b.settings.reduce((mask,_,i)=>b.removedSubjects?.includes(i)?mask:mask|(1<<i),0)
}
function scopePerson(p       ,b     ){
 const active=activeMask(b);
 return {...p,mask:owns(p)?active:p.mask&active}
}
async function requireActiveMask(db           ,school       ,mask       ){
 const result=await db.prepare('SELECT book FROM schools WHERE id=? AND active=1').bind(school).first               ();
 if(!result)deny();
 if((activeMask(JSON.parse(result.book))&mask)!==mask)reject(422,'사용 중인 과목만 선택해 주세요. 과목 목록을 다시 확인해 주세요.');
 return mask
}
const subjectTitle=(name       ,i       )=>i===0&&name==='영어 랩실'?'영어':name;
async function manageCatalog(db           ,b     ,p       ,c                              ){
 if(!owns(p))deny();
 const names=b.settings.map((room,i)=>subjectTitle(room.name,i)),removed=new Set(b.removedSubjects||[]);
 const index=c.kind==='add'?names.length:c.sub;
 if(c.kind!=='add'&&(!b.settings[index]||removed.has(index)!==(c.kind==='restore')))conflict();
 if(c.kind==='remove'){
  if(names.length-removed.size<=1)reject(422,'과목은 한 개 이상 남겨 주세요.');
  if(b.db.some(x=>x.sub===index)||b.bookings.some(x=>x.sub===index)||b.camps?.some(x=>x.sub===index)||b.closures?.some(x=>x.sub===index))
   reject(422,'이 과목에 연결된 수업, 특강, 보강 또는 휴원일이 있어요. 기록을 보호하기 위해 삭제할 수 없어요.');
  const linked=await db.prepare("SELECT id FROM members WHERE school=? AND role='teacher' AND (mask & ?)<>0 LIMIT 1").bind(p.school,1<<index).first();
  if(linked)reject(422,'담당 선생님이 있어요. 학원 관리에서 선생님의 담당 과목을 먼저 변경해 주세요.');
  removed.add(index)
 }else if(c.kind==='restore'){
  removed.delete(index)
 }else{
  const name=c.name.normalize('NFKC').trim().replace(/\s+/g,' ');
  if(!/^[가-힣A-Za-z0-9][가-힣A-Za-z0-9 ·+()._/-]{0,19}$/.test(name))
   reject(422,'과목명은 한글, 영문, 숫자로 시작하는 20자 이내로 입력해 주세요.');
  const key=(s       )=>s.replace(/\s/g,'').toLowerCase();
  if(['전체','전체과목','영어랩실'].includes(key(name)))reject(422,'다른 과목명을 입력해 주세요. 영어 랩실은 ‘영어’로 표시해요.');
  const dup=names.findIndex((s,i)=>i!==index&&key(s)===key(name));
  if(dup>=0)reject(422,removed.has(dup)?'삭제한 과목에 같은 이름이 있어요. 목록에서 복원해 주세요.':'같은 이름의 과목이 있어요.');
  if(c.kind==='add'){
   if(names.length>=31)reject(422,'과목은 삭제한 과목을 포함해 31개까지 관리할 수 있어요. 삭제한 과목을 복원해 이름을 변경해 주세요.');
   b.settings.push({name,limit:0,duration:60,open:780,close:1140})
  }else b.settings[index].name=!b.features&&index===0&&name==='영어'?rooms[0]:name
 }
 if(removed.size)b.removedSubjects=[...removed];else delete b.removedSubjects
}
const editableClosure=(p       ,c        )=>owns(p)?c.sub===undefined:c.sub!==undefined&&allowed(p,c.sub);
const eq=(a        ,b        )=>JSON.stringify(a)===JSON.stringify(b);
const addMember="INSERT INTO members(id,email,uid,school,role,mask,label,stamp,created) VALUES(?,?,?,?,?,?,?,?,?)";
async function team(db           ,p       ){
 if(!owns(p))deny();
 const staff=await db.prepare("SELECT m.id,m.label,COALESCE(l.handle,m.email) AS email,m.mask,m.stamp,COALESCE(l.seen,m.uid IS NOT NULL) AS joined,l.handle FROM members m LEFT JOIN logins l ON l.member=m.id WHERE m.school=? AND m.role='teacher' ORDER BY created").bind(p.school).all();
 return {staff:staff.results}
}
function view(p       ,s       ,same        ,b     =empty(),size        ){
 const meta={stamp:p.stamp,school:s.label,role:p.role,host:false,mask:p.mask,label:p.label,email:p.email,rev:s.rev,updated:s.updated,retainedFrom:s.retained_from};
 if(same)return {...meta,same:true};

 p=scopePerson(p,b);
 meta.mask=p.mask;
 const defaults=empty().settings;
 let enrollmentEvents;
 if(owns(p)){
  const active=new Map                    ();
  for(const r of b.db)if(r.studentKey&&enrolled(r,kstDay())){
   if(!active.has(r.studentKey))active.set(r.studentKey,new Set());
   active.get(r.studentKey) .add(r.sub)
  }
  enrollmentEvents=(b.enrollmentEvents||[]).map(({studentKey,...event})=>({...event,current:studentKey?[...(active.get(studentKey)||[])].sort():event.kind==='exit'?[]:null}))
 }
 const welcome=teacherWelcome(b,p,kstDay());
 const welcomeTasks=owns(p)?undefined:welcome,directorWelcome=owns(p)?welcome:undefined;
 const lessonUpdates=b.lessonUpdates?.filter(e=>allowed(p,e.sub));
 return {...meta,needsSetup:!!b.needsSetup,features:b.features,separateStudents:owns(p)?b.separateStudents:undefined,originals:owns(p)?b.originals:undefined,pastCourses:owns(p)?b.pastCourses:undefined,roomPlans:b.roomPlans?.filter(x=>allowed(p,x.sub)&&(!x.draft||owns(p))),removedSubjects:owns(p)?b.removedSubjects:undefined,camps:b.camps?.filter(c=>allowed(p,c.sub)).map(c=>owns(p)?c:{...c,changes:c.changes.filter(item=>!item.directorOnly)}),enrollmentEvents,welcomeTasks,directorWelcome,lessonUpdates,used:owns(p)?usage(size||s.packed_bytes):undefined,book:{closures:(b.closures||[]).filter(c=>c.sub===undefined||allowed(p,c.sub)),holidayOpenDays:b.holidayOpenDays||[],db:b.db.filter(r=>allowed(p,r.sub)),bookings:b.bookings.filter(k=>allowed(p,k.sub)),settings:b.settings.map((r,i)=>owns(p)||allowed(p,i)?r:{...defaults[3],name:""})}}
}
const onDay=(r    ,d       )=>r.camp?r.camp.dates.includes(d):r.start<=d&&(!r.end||r.end>d)&&new Date(d).getUTCDay()===r.w;
function at(r    ,d       ){const t=Object.keys(r.times).filter(x=>x<=d).sort().at(-1);return r.special[d]??(t?r.times[t]:-1)}
function sameLearner(a    ,b    ){
 if(a.id===b.id)return true;
 if(a.studentKey&&b.studentKey)return a.studentKey===b.studentKey;
 if(a.tag||b.tag)return a.name===b.name&&!!a.tag&&a.tag===b.tag;
 return a.name===b.name
}
// Keep the cost of a normal roll call proportional to edited dates, even
// when years of completed special lessons are retained for attendance history.
function affectedAttendanceDays(patch                      ){
 if(patch.initial||patch.rooms.length||patch.closures||patch.holidayOpenDays)return;
 const days=new Set        ();
 for(const {before,after} of patch.rows){
  if(!before||!after)return;
  const {marks:oldMarks,notes:notes1,memoLog:log1,handled:h1,videoMarks:v1,...a}=before.row;
  const {marks,notes:notes2,memoLog:log2,handled:h2,videoMarks:v2,...b}=after.row;
  if(!eq(a,b))return;
  for(const d of [...Object.keys(oldMarks),...Object.keys(marks)])if(oldMarks[d]!==marks[d])days.add(d);
  if(!eq(before.bookings,after.bookings))for(const k of [...before.bookings,...after.bookings])days.add(k.date)
 }
 return days
}
// Special lessons are independent attendance rows. Regular schedules always remain
// intact. A temporary change applies only on an actual, open, assigned date.
function campOverride(b     ,r    ,d       ){
 if(r.once||!b.camps?.length)return;
 return b.db.find(x=>x.camp&&x.camp.mode!=='keep'&&x.sub===r.sub&&
   sameLearner(x,r)&&x.camp.dates.includes(d)&&!isClosed(b,r.sub,d))?.camp
}
function campDayList(info                         ,slot       ){
 const result         =[];
 for(let d=info.from;d<=info.to;d=offsetDay(d,1))if(info.slots[slot].days.includes(weekday(d)))result.push(d);
 return result
}
// A seat that was freed by a temporary skip or move may have been filled
// meanwhile. Check the restored regular class before releasing the assignment.
function campRestorations(prior     ,next     ){
 const released=new Map              (),today=kstDay();
 const remaining=new Map(next.db.filter(x=>x.camp).map(x=>[x.id,new Set(x.camp .dates)]));
 for(const r of prior.db){
  if(!r.camp||r.camp.mode==='keep')continue;
  for(const d of r.camp.dates){
   if(d<today||remaining.get(r.id)?.has(d)||isClosed(prior,r.sub,d))continue;
   if(!released.has(d))released.set(d,[]);
   released.get(d) .push(r)
  }
 }
 return released
}
function validateCamps(b     ,p       ,checkDays             ,restored                   ){
 if(!b.camps?.length&&!restored?.size)return;
 const byDay=new Map              (),lookup=new Map(b.db.map(r=>[r.id,r]));
 const camps=new Map((b.camps||[]).map(c=>[c.id,c])),base      =[],videos                      =[];
 for(const r of b.db){
  if(r.withdrawn)continue;
  if(!r.camp){
   base.push(r);
   for(const a of lessonRules(r))if(a.kind==='video'&&a.start!=null)videos.push({r,a});
   continue
  }
  for(const d of r.camp.dates){
   if(checkDays&&!checkDays.has(d)||isClosed(b,r.sub,d))continue;
   if(!byDay.has(d))byDay.set(d,[]);
   byDay.get(d) .push(r)
  }
 }
 for(const d of restored?.keys()||[])if(!byDay.has(d))byDay.set(d,[]);
 for(const [d,active] of byDay){
                                                                         
  const blocks        =[],counts=new Map               ();
  for(const r of active){
   const tag=r.camp ,slot=camps.get(tag.key)?.slots[tag.slot];
   if(!slot)invalid();
   const key=tag.key+'/'+tag.slot,n=(counts.get(key)||0)+1;
   counts.set(key,n);
   if(slot.limit&&n>slot.limit)reject(422,d+' 특강 정원 '+slot.limit+'명을 넘어요. 인원이나 정원을 확인해 주세요.');
   if(active.some(x=>x!==r&&x.camp .key===tag.key&&x.camp .slot===tag.slot&&sameLearner(x,r)))
    reject(422,d+' 같은 학생이 이미 이 시간에 배정되어 있어요.');
   blocks.push({r,start:slot.start,end:slot.start+slot.length,kind:'특강',changed:true})
  }
  for(const r of base){
   if(!onDay(r,d)||isClosed(b,r.sub,d))continue;
   const overrides=r.once?[]:active.filter(x=>x.sub===r.sub&&x.camp .mode!=='keep'&&sameLearner(r,x));
   if(overrides.length>1)reject(422,d+' 정규수업 조정이 중복돼요. 한 시간대에서만 조정해 주세요.');
   const t=overrides[0]?.camp;
   if(t?.mode==='skip'){
    if(r.marks[d])reject(422,d+' 정규수업에 이미 출결이 있어 쉬는 날로 바꿀 수 없어요.');
    continue
   }
   if(['x','o','n'].includes(r.marks[d]))continue;
   const start=t?.time??at(r,d);
   if(t&&start+r.duration>1440)reject(422,d+' 정규수업 종료 시간을 확인해 주세요.');
   const returned=!r.once&&restored?.get(d)?.some(x=>x.sub===r.sub&&sameLearner(r,x));
   blocks.push({r,start,end:start+r.duration,kind:returned?'복귀할 정규수업':'수업',changed:!!t||!!returned})
  }
  for(const k of b.bookings)if(k.date===d&&lookup.has(k.id))
   blocks.push({r:lookup.get(k.id) ,start:k.start,end:k.start+k.length,kind:'보강',changed:false});
  for(const x of blocks){
   if(!x.changed)continue;
   const cap=b.settings[x.r.sub].limit;
   const who=(allowed(p,x.r.sub)?x.r.name+(x.r.tag?' ('+x.r.tag+')':'')+' · ':'')+(x.kind==='복귀할 정규수업'?'원래 시간으로 돌아갈 정규수업이 ':'');
   const events           =[];
   for(const o of blocks){
    if(o===x)continue;
    if(o.r.provisional&&o.r.special[d]===undefined&&(sameLearner(o.r,x.r)||cap&&o.r.sub===x.r.sub))
     reject(422,d+' 시간이 정해지지 않은 수업이 있어요. 먼저 시간을 확인해 주세요.');
    if(o.end<=x.start||x.end<=o.start)continue;
    if(sameLearner(o.r,x.r))reject(422,d+' '+who+(o.kind==='수업'?'기존 수업':o.kind)+'과 시간이 겹쳐요. 날짜나 정규수업 조정을 확인해 주세요.');
    if(cap&&o.r.sub===x.r.sub&&(o.kind==='보강'||!['x','o','n'].includes(o.r.marks[d])))
     events.push([Math.max(x.start,o.start),1],[Math.min(x.end,o.end),-1])
   }
   for(const {r,a} of videos)if(a.start >=x.start&&a.start <x.end&&sameLearner(r,x.r)&&!isClosed(b,r.sub,d)&&videoOn(r,a,d)){
    // A video in the same registration normally shares the classroom row.
    if(x.kind==='복귀할 정규수업'&&sameRegistration(r,x.r))continue;
    reject(422,d+' '+who+'개별 일정 시작 시간과 겹쳐요. 다른 시간을 골라 주세요.')
   }
   if(cap&&!['x','o','n'].includes(x.r.marks[d])){
    let count=1;
    for(const [,n]of events.sort((a,b)=>a[0]-b[0]||a[1]-b[1])){
     count+=n;
     if(count>cap)reject(422,d+' 교실 정원 '+cap+'명을 넘어요. 특강과 정규수업 인원을 확인해 주세요.')
    }
   }
  }
 }
}
function changeCamp(b     ,p       ,c                            ){
 const today=kstDay();
 const info               =c.kind==='create'?{...c.info,id:uuid(),changes:[]}:b.camps?.find(x=>x.id===c.key);
 if(!info||!allowed(p,info.sub)||!['teacher','director'].includes(p.role))deny();
 const rows=b.db.filter(x=>x.camp?.key===info.id);
 const lastActive=info.ended?offsetDay(info.ended,-1):info.to;
 let message='',count=0,first='',last='';
 if(c.kind==='create'){
  if(info.to<info.from||info.to>offsetDay(info.from,365))reject(422,'특강 기간은 시작일부터 최대 366일까지로 정해 주세요.');
  for(const [i,s] of info.slots.entries()){
   if(s.start+s.length>1440)reject(422,(i+1)+'번째 시간대는 당일 밤 12시까지 마칠 수 있어요.');
   const days=campDayList(info,i).filter(d=>!isClosed(b,info.sub,d));
   if(!days.length)reject(422,(i+1)+'번째 시간대에 수업일이 없어요. 요일과 휴원일을 확인해 주세요.');
   if(info.slots.slice(0,i).some(o=>o.start===s.start&&days.some(d=>o.days.includes(weekday(d)))))
    reject(422,'같은 요일에 시작 시간이 중복돼요.');
   count+=days.length
  }
  (b.camps??=[]).push(info);
  message='시간표 생성 · 총 '+count+'회'
 }else if(c.kind==='correct'){
  if(!owns(p))deny();
  if(!allowed(p,c.sub))reject(422,'사용 중인 과목을 선택해 주세요.');
  if(info.sub!==c.sub){
   if(rows.some(r=>r.camp .mode!=='keep'))
    reject(422,'정규수업을 쉬거나 시간을 조정한 배정이 있어요. 해당 배정을 먼저 확인해 주세요.');
   for(const [i,slot] of info.slots.entries()){
    if(!campDayList(info,i).some(d=>!isClosed(b,c.sub,d)))reject(422,(i+1)+'번째 시간대에 수업일이 없어요. 새 과목의 휴원일을 확인해 주세요.');
   }
   if(rows.some(r=>r.camp .dates.some(d=>isClosed(b,r.sub,d)!==isClosed(b,c.sub,d))))
    reject(422,'두 과목의 휴원일이 달라 학생의 특강 날짜가 달라져요. 휴원일이나 배정을 먼저 확인해 주세요.');
   transferSubject(b,rows,c.sub);
   info.sub=c.sub;
   // The previous history can contain names no longer assigned to this class.
   for(const entry of info.changes)entry.directorOnly=true
  }
  info.title=c.title;info.teacher=c.teacher;
  message='특강 이름·과목·담당 정보 수정'
 }else if(c.kind==='assign'){
  const slot=info.slots[c.slot];
  if(!slot||lastActive<today||c.from<info.from||c.to>lastActive||c.to<c.from||
    c.days.some(w=>!slot.days.includes(w))||(c.mode==='move')!==(c.time!==undefined))invalid();
  const dates=campDayList(info,c.slot).filter(d=>c.from<=d&&d<=c.to&&c.days.includes(weekday(d)));
  const open=dates.filter(d=>!isClosed(b,info.sub,d));
  if(!open.length)reject(422,'선택한 기간에 수업일이 없어요. 요일과 휴원일을 확인해 주세요.');
  first=open[0];last=open.at(-1) ;count=open.length;
  let next=Math.max(0,...b.db.map(x=>x.id))+1;
  const names         =[];
  for(const member of c.members){
   let name       ,tag                 ,studentKey                 ,guest               ;
   if('id' in member){
    const source=b.db.find(x=>x.id===member.id);
    if(!source||!allowed(p,source.sub)||source.withdrawn||(!source.camp&&!enrolled(source,today)))deny();
    name=source.name;tag=source.tag;studentKey=source.studentKey;guest=source.camp?.guest
   }else{
    name=member.name;tag=member.tag;guest=true;
    if(b.db.some(x=>allowed(p,x.sub)&&!x.withdrawn&&(x.camp||enrolled(x,today))&&x.name===name&&(!tag||(x.tag||'')===tag)))
     reject(422,'같은 이름이 있어요. 명단에서 선택하거나 동명이인 구분을 추가해 주세요.');
    studentKey=uuid()
   }
   const start=dates[0];
   const r    ={id:next++,name,tag,studentKey,sub:info.sub,once:true,w:weekday(start),start,end:offsetDay(dates.at(-1) ,1),
    times:{[start]:slot.start},marks:{},special:{},duration:slot.length,
    camp:{key:info.id,slot:c.slot,dates,mode:c.mode,time:c.time,guest}};
   if(c.mode!=='keep'){
    const targets=b.db.filter(x=>!x.withdrawn&&!x.once&&x.sub===info.sub&&sameLearner(x,r)&&open.some(d=>onDay(x,d)));
    if(new Set(targets.map(x=>x.studentKey||studentGroup(x))).size>1)
     reject(422,name+' 학생의 정규수업이 여러 등록에 걸쳐 있어요. 동명이인 구분을 확인해 주세요.');
    if(!targets.length)reject(422,name+' 학생은 해당 날짜에 조정할 정규수업이 없어요. ‘그대로 유지’를 선택해 주세요.');
    if(targets.some(x=>open.some(d=>onDay(x,d)&&(x.marks[d]||x.special[d]!==undefined))))
     reject(422,name+' 학생의 출결 또는 개별 시간 변경이 이미 있어요. 정규수업을 유지하거나 기간을 바꿔 주세요.')
   }
   b.db.push(row.parse(r));
   names.push(name)
  }
  message=names.slice(0,3).join(', ')+(names.length>3?' 외 '+(names.length-3)+'명':'')+' 배정 · '+first.slice(5)+'부터 '+count+'회'+(c.mode==='skip'?' · 정규수업 휴강':c.mode==='move'?' · 정규 시간 조정':'')
 }else if(c.kind==='limit'){
  if(!info.slots[c.slot]||lastActive<today)invalid();
  info.slots[c.slot].limit=c.limit;
  message=c.limit?'정원 '+c.limit+'명으로 변경':'정원 제한 해제'
 }else{
  const affected=c.kind==='leave'?rows.filter(x=>x.id===c.id):rows;
  if(c.kind==='leave'&&!affected.length)conflict();
  const remove=new Set        ();
  if(c.kind!=='delete'&&(c.from<info.from||c.from>lastActive))invalid();
  for(const r of affected){
   const keep=r.camp .dates.filter(d=>c.kind!=='delete'&&d<c.from);
   if(Object.keys(r.marks).some(d=>!keep.includes(d))||b.bookings.some(k=>k.id===r.id&&!keep.includes(k.from)))
    reject(422,'출결이나 보강 기록이 있어요. 기록이 있는 날짜 다음 날부터 종료해 주세요.');
   if(c.kind==='end'&&info.makeup==='period'&&b.bookings.some(k=>k.id===r.id&&k.date>=c.from&&r.marks[k.from]==='x'))
    reject(422,'종료일 이후의 특강 보강 예약을 먼저 확인해 주세요.');
   count+=r.camp .dates.length-keep.length;
   if(!keep.length)remove.add(r.id);
   else{r.camp .dates=keep;r.end=offsetDay(keep.at(-1) ,1)}
  }
  b.db=b.db.filter(r=>!remove.has(r.id));
  if(c.kind==='delete'){
   b.camps=b.camps .filter(x=>x.id!==info.id);
   message='시간표 삭제'
  }else if(c.kind==='end'){
   info.ended=c.from;message=c.from.slice(5)+'부터 특강 종료'
  }else{
   if(!count)reject(422,'선택한 날짜 이후에 배정된 수업이 없어요.');
   message=affected[0].name+' · '+c.from.slice(5)+'부터 배정 해제'
  }
 }
 info.changes.unshift({ts:Date.now(),by:owns(p)?'원장님':'선생님',message});
 info.changes.length=Math.min(info.changes.length,20);
 return {key:info.id,message,count,first,last}
}

// Completion follows the actual booked day, including a lesson taken in
// advance. Without a booking the original absence is the earliest date.
function checkCompletion(from       ,k                  ,today       ){
 if((k?.date??from)>today)reject(422,k?'예약한 보강일 당일부터 완료할 수 있어요.':'결석일 전에는 먼저 보강 날짜와 시간을 예약해 주세요.')
}
function checkCompletedEdits(before           ,after      ,today       ){
 const r=after.row;
 const past=new Map(before?.bookings.map(k=>[k.from,k]));
 const current=new Map(after.bookings.map(k=>[k.from,k]));
 for(const d of Object.keys(r.marks)){
  if(r.marks[d]==='n'&&before?.row.marks[d]!=='n'&&before?.row.marks[d]!=='x')reject(422,'결석으로 기록된 수업만 보강 없음으로 처리할 수 있어요.');
  if(r.marks[d]!=='o')continue;
  const prior=past.get(d),next=current.get(d);
  // Preserve untouched historical records, including imported data.
  if(before?.row.marks[d]==='o'&&prior?.date===next?.date)continue;
  checkCompletion(d,next,today);
  if(prior&&prior.date>today&&!next)checkCompletion(d,prior,today)
 }
}
function checkBooking(b     ,k        ){
 const start=k.start,end=start+k.length,s=b.settings[k.sub];
 if(start<s.open||end>s.close)reject(422,"교실의 보강 가능 시간을 확인해 주세요.");
 const events           =[];
 const lookup=new Map(b.db.map(r=>[r.id,r])),student=lookup.get(k.id);
 if(!student)invalid();
 if(isClosed(b,k.sub,k.date))reject(422,'휴원일에는 보강을 예약할 수 없어요. 다른 날짜를 골라 주세요.');
 if(b.db.some(r=>!r.withdrawn&&sameLearner(student,r)&&lessonRules(r).some(a=>
  a.start!=null&&a.start>=start&&a.start<end&&videoOn(r,a,k.date))))
  reject(422,'이 학생의 개별 일정과 보강 시간이 겹쳐요. 다른 시간을 골라 주세요.');
 function add(other              ,sub       ,t       ,n       ){
  if(t>=end||t+n<=start)return;
  if(other&&sameLearner(student ,other))reject(422,"이 학생의 다른 일정과 시간이 겹쳐요. 다른 시간을 골라 주세요.");
  if(sub===k.sub)events.push([Math.max(start,t),1],[Math.min(end,t+n),-1])
 }
 for(const r of b.db){
  if(r.withdrawn||!onDay(r,k.date)||['x','o','n'].includes(r.marks[k.date]))continue;
  if(r.provisional){
   if(sameLearner(student,r)||(s.limit&&(r.sub===k.sub||r.unknown)))reject(422,"미확정 수업이 있어요. 원장님께 시간 확인을 요청하세요.");
   continue
  }
  const special=campOverride(b,r,k.date);
  if(special?.mode!=='skip'&&!(r.camp&&isClosed(b,r.sub,k.date)))add(r,r.sub,special?.time??at(r,k.date),r.duration)
 }
 for(const o of b.bookings)if(k!==o&&o.date===k.date)add(lookup.get(o.id),o.sub,o.start,o.length);
 let count=0;for(const [,n]of events.sort((a,b)=>a[0]-b[0]||a[1]-b[1])){count+=n;if(s.limit&&count>=s.limit)reject(422,"방금 정원이 찼어요. 다른 시간을 골라 주세요.")}
}
const absentOn=(r    ,d       )=>['x','o','n'].includes(r.marks[d]);
// Existing bookings do not appear in the set of newly created reservations.
// Check moved lessons even in a room with no attendance limit.
function checkExistingMakeups(b     ,r    ,old              ,rows                  ){
 function time(x    ,d       ){
  if(x.withdrawn||!onDay(x,d)||absentOn(x,d))return;
  const override=campOverride(b,x,d);
  if(override?.mode!=='skip')return override?.time??at(x,d)
 }
 for(const k of b.bookings){
  const owner=rows.get(k.id)?.row;
  if(!owner||!sameLearner(r,owner))continue;
  const t=time(r,k.date);
  if(t===undefined||t>=k.start+k.length||k.start>=t+r.duration)continue;
  if(old&&old.duration===r.duration&&time(old,k.date)===t)continue;
  reject(422,k.date+' 보강과 시간이 겹쳐요. 정규 수업이나 보강 시간을 바꿔 주세요.')
 }
}
// A weekly seat check only needs dates where occupancy can change, plus the
// first regular week following each date-specific exception.
function checkRoom(b     ,r    ,from       ,studentConflicts=false,oneDay=false){
 const limit=b.settings[r.sub].limit;
 if(!limit&&!studentConflicts&&!oneDay)return;
 const dates=new Set        ([from]);
 const candidates=b.db.filter(x=>!x.camp&&!x.withdrawn&&x.w===r.w&&(!x.end||x.end>from)&&
  (limit&&x.sub===r.sub||studentConflicts&&sameLearner(x,r)||x===r));
 const addDate=(d       ,exception=false)=>{
  if(d<from||weekday(d)!==r.w||r.end&&d>=r.end)return;
  dates.add(d);if(exception)dates.add(offsetDay(d,7))
 };
 if(!oneDay){
  for(const x of b.db)if(x.camp&&x.sub===r.sub)for(const d of x.camp.dates)addDate(d,true);
  for(const x of candidates){
   addDate(x.start);
   for(const d of Object.keys(x.times))addDate(d);
   for(const d of [...Object.keys(x.special),...Object.keys(x.marks)])addDate(d,true)
  }
 }
 const bookings=new Map                  ();
 for(const k of b.bookings)if((oneDay?k.date===from:k.date>=from)&&weekday(k.date)===r.w){
  if(!oneDay)addDate(k.date);
  const items=bookings.get(k.date)||[];items.push(k);bookings.set(k.date,items)
 }
 for(const d of [...dates].sort()){
  if(!onDay(r,d)||['x','o','n'].includes(r.marks[d])||studentConflicts&&!oneDay&&r.special[d]!==undefined)continue;
  const override=campOverride(b,r,d);
  if(override?.mode==="skip")continue;
  const t=override?.time??at(r,d),end=t+r.duration,events           =[];
  function add(x              ,sub       ,start       ,length       ){
   if(start>=end||start+length<=t)return;
   if(studentConflicts&&x&&sameLearner(x,r))reject(422,d+' 이 학생의 다른 수업이나 보강이 겹쳐요.');
   if(limit&&sub===r.sub)events.push([Math.max(t,start),1],[Math.min(end,start+length),-1])
  }
  for(const x of candidates){
   if(x.id===r.id||!onDay(x,d)||['x','o','n'].includes(x.marks[d]))continue;
   if(x.provisional)reject(422,d+' 시간이 정해지지 않은 수업이 있어요.');
   const o=campOverride(b,x,d);
   if(o?.mode!=="skip")add(x,x.sub,o?.time??at(x,d),x.duration)
  }
  for(const k of bookings.get(d)||[]){
   const owner=b.db.find(x=>x.id===k.id);
   if(oneDay&&owner&&sameLearner(owner,r)&&k.start<end&&t<k.start+k.length)
    reject(422,d+' 보강과 시간이 겹쳐요. 예약 시간을 먼저 확인해 주세요.');
   add(owner,k.sub,k.start,k.length)
  }
  let seats=0;
  for(const [,v] of events.sort((a,b)=>a[0]-b[0]||a[1]-b[1])){
   seats+=v;
   if(limit&&seats>=limit)reject(422,d+' 이 시간은 정원이 찼어요. 다른 시간을 골라 주세요.')
  }
 }
}
function protectVideoAttendance(b     ,r    ){
 for(const x of registration(b,r)){
  for(const d of Object.keys(x.videoMarks||{})){
   if(onDay(r,d)&&lessonRules(x).some(a=>videoOn(x,a,d)))
    reject(422,d+' 개별 일정 출결이 이미 있어요. 해당 날짜의 출결을 확인하거나 다음 수업일부터 적용해 주세요.')
  }
 }
}
function fixed(r    ){
 const {marks,videoMarks,handled,memoLog,notes,special,...rest}=r;
 return rest
}
function teacherEnrollment(b     ,p       ,patch                      ){
 if(!patch.enroll||owns(p))return patch;
 if(p.role!=='teacher'||patch.initial||patch.rooms.length||patch.closures||patch.holidayOpenDays)deny();
 const {group,link}=patch.enroll;
 if(!patch.rows.length||patch.rows.length>7)invalid();
 const weekdays=new Set        (),ids=new Set        ();
 for(const {id,before,after} of patch.rows){
  if(before||!after||after.bookings.length)deny();
  const r=after.row,oneDay=new Date(Date.parse(r.start)+86400000).toISOString().slice(0,10);
  if(!allowed(p,r.sub)||r.camp||r.source||r.alerts||r.handled||r.memoLog||r.notes||r.videoMarks||r.studentKey||r.withdrawn||r.provisional||r.estimated||r.unknown||r.tint!==undefined||Object.keys(r.marks).length||Object.keys(r.special).length)deny();
  if(r.id!==id||ids.has(id)||r.family!==group||r.name.length>20||weekdays.has(r.w)||new Date(r.start).getUTCDay()!==r.w||
   Object.keys(r.times).length!==1||r.times[r.start]===undefined||(r.once?r.end!==oneDay:!!r.end))invalid();
  weekdays.add(r.w);ids.add(id)
 }
 // The teacher's roster omits other subjects, so only the server allocates permanent IDs.
 const used=new Set(b.db.map(r=>r.id)),nextGroup='group-'+uuid();
 let id=1;
 const rows=patch.rows.map(({after})=>{
  while(used.has(id))id++;
  const row={...after .row,id,family:nextGroup};used.add(id++);
  return {id:row.id,before:null,after:{row,bookings:[]}}
 });
 return {...patch,rows,enroll:{...patch.enroll,group:nextGroup,link}}
}
const cachedDays=new WeakMap                    ();
// Evaluate the final book, including edits committed by a concurrent writer.
// A weekly timetable can only change at a boundary or a dated exception.
// Sample the first occurrence after each boundary, and the following week
// for exceptions. No arbitrary end date or day-by-day scan of a long break.
function checkRoomPolicy(b     ,prior          ,updates                               ,today       ){
 const clock=(t       )=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
 for(const [sub,s] of b.settings.entries()){
  const old=updates.find(x=>x.sub===sub)?.before;
  const lower=!!old&&s.limit>0&&(!old.limit||s.limit<old.limit);
  const later=!!old&&s.open>old.open,earlier=!!old&&s.close<old.close;
  if(!lower&&!later&&!earlier&&!prior)continue;
  const dates=new Set        (),reservations=new Map                  ();
  for(const k of b.bookings){
   if(k.sub!==sub||k.date<today)continue;
   const end=k.start+k.length;
   const reopened=prior&&isClosed(prior,sub,k.date)&&!isClosed(b,sub,k.date);
   if(((later||reopened)&&k.start<s.open)||((earlier||reopened)&&end>s.close))
    reject(422,k.date+' '+clock(k.start)+'~'+clock(end)+' 보강이 '+s.name+'의 허용 시간('+clock(s.open)+'~'+clock(s.close)+') 밖이에요. 보강 예약이나 가능 시간을 확인해 주세요.');
   dates.add(k.date);
   if(!reservations.has(k.date))reservations.set(k.date,[]);
   reservations.get(k.date) .push(k)
  }
  if(!s.limit||(!lower&&!prior))continue;
  const weekly=Array.from({length:7},()=>[]         ),camps=new Map              ();
  const exception=(d       )=>{if(d>=today){dates.add(d);dates.add(offsetDay(d,7))}};
  const week=(d       )=>{if(d>=today)for(let i=0;i<7;i++)dates.add(offsetDay(d,i))};
  week(today);
  for(const r of b.db){
   if(r.sub!==sub||r.withdrawn)continue;
   if(r.camp){
    for(const d of r.camp.dates)if(d>=today){
     exception(d);
     if(!camps.has(d))camps.set(d,[]);
     camps.get(d) .push(r)
    }
    continue
   }
   if(r.end&&r.end<=today)continue;
   weekly[r.w].push(r);
   for(const d of [r.start,...Object.keys(r.times)])if(d>=today)dates.add(nextWeekday(d,r.w));
   if(r.end)dates.add(nextWeekday(r.end,r.w));
   for(const d of Object.keys(r.special))exception(d);
   for(const d of Object.keys(r.marks))if(d>=today&&absentOn(r,d))exception(d)
  }
  for(const c of [...(b.closures||[]),...(prior?.closures||[])]){
   if(c.end<today||c.sub!==undefined&&c.sub!==sub)continue;
   week(c.start);week(offsetDay(c.end,1))
  }
  for(const [year,days] of Object.entries(holidayBaseline))for(const [md] of days)exception(year+'-'+md);
  for(const d of cachedDays.get(b.settings)||[])exception(d);
  for(const d of [...dates].sort()){
   if(d>'2200-12-31'||isClosed(b,sub,d)||!lower&&(!prior||!isClosed(prior,sub,d)))continue;
   const events           =[],active=camps.get(d)||[];
   const add=(t       ,n       )=>events.push([t,1],[t+n,-1]);
   let pending=0;
   for(const r of weekly[weekday(d)]){
    if(!onDay(r,d)||absentOn(r,d))continue;
    const override=!r.once&&active.length?campOverride(b,r,d):undefined;
    if(override?.mode==='skip')continue;
    if(r.provisional&&r.special[d]===undefined&&override?.time===undefined){pending++;continue}
    add(override?.time??at(r,d),r.duration)
   }
   for(const r of active)if(!absentOn(r,d))add(at(r,d),r.duration);
   for(const k of reservations.get(d)||[])add(k.start,k.length);
   let count=0,peak=0,when=0;
   for(const [t,n] of events.sort((x,y)=>x[0]-y[0]||x[1]-y[1])){
    count+=n;
    if(count>peak){peak=count;when=t}
   }
   if(peak>s.limit)reject(422,d+' '+clock(when)+' '+s.name+'에 '+peak+'명이 겹쳐 정원 '+s.limit+'명을 넘어요. 수업·보강 일정이나 정원을 확인해 주세요.');
   if(peak+pending>s.limit)reject(422,d+' '+s.name+'에 시간이 미정인 수업이 있어요. 정원을 확인할 수 있도록 수업 시간을 먼저 정해 주세요.')
  }
 }
}

// Compare only changed fields. Historical marks stay readable and editable
// notes or unrelated settings must not be blocked by a prior closure.
function guardClosedAttendance(b     ,before           ,after      ){
 const r=after.row;
 for(const key of ['marks','videoMarks']         ){
  const old=before?.row[key]||{},next=r[key]||{};
  for(const d of new Set([...Object.keys(old),...Object.keys(next)])){
   if(old[d]===next[d])continue;
   // Completing a previously booked makeup does not release or restore
   // the regular seat. Its own session may be on a different, open day.
   const completing=key==='marks'&&old[d]==='x'&&next[d]==='o';
   const k=completing?after.bookings.find(x=>x.from===d):undefined;
   const prior=k&&before?.bookings.some(x=>eq(x,k));
   const session=prior?k.date:d;
   if(isClosed(b,r.sub,session))reject(422,session+' · 휴원일에는 출결을 변경할 수 없어요. 휴원 설정을 확인해 주세요.');
   if(next[d]==='o'&&key==='marks'&&!prior){
    const target=after.bookings.find(x=>x.from===d);
    if(target&&isClosed(b,r.sub,target.date))reject(422,target.date+' · 휴원일에는 보강을 완료할 수 없어요.')
   }
  }
 }
}

function apply(b     ,p       ,patch                      ){
 const teacherAdds=!!patch.enroll&&!owns(p);
 patch=teacherEnrollment(b,p,patch);
 const today=kstDay();
 const priorClosures=patch.closures||patch.holidayOpenDays?{...b}:null;
 if(patch.initial)deny();
 if(patch.closures){
  if([...patch.closures.before,...patch.closures.after].some(c=>!editableClosure(p,c)))deny();
  const existing=b.closures||[];
  if(!eq(existing.filter(c=>editableClosure(p,c)),patch.closures.before))conflict();
  const after=[...existing.filter(c=>!editableClosure(p,c)),...patch.closures.after];
  if(after.length>1000||new Set(after.map(c=>JSON.stringify([c.sub,c.start,c.end,c.label]))).size!==after.length)invalid();
  b.closures=after
 }
 if(patch.holidayOpenDays){
  if(!owns(p))deny();
  if(!eq(b.holidayOpenDays||[],patch.holidayOpenDays.before))conflict();
  b.holidayOpenDays=[...patch.holidayOpenDays.after].sort()
 }
 const rows=new Map              (b.db.map(r=>[r.id,{row:r,bookings:[]}]));
 for(const k of b.bookings)rows.get(k.id)?.bookings.push(k);
 const changed          =[];
 if(patch.enroll&&patch.initial||patch.roomChoices!==undefined&&(patch.enroll||patch.initial||!owns(p)))deny();
 const newRegular      =[];
 const videoChanges                                           =[];
 const alarmChanges                             =[];
 const roomChecks                      =[];
 if(new Set(patch.rooms.map(x=>x.sub)).size!==patch.rooms.length)invalid();
 for(const {sub,before,after}of patch.rooms){
  if(!owns(p)||!allowed(p,sub))deny();
  if(!eq(room.parse(b.settings[sub]),before))conflict();
  if(after.name!==before.name||after.close<=after.open)invalid();
  b.settings[sub]=after
 }
 const ids=new Set        ();
 for(const {id,before,after}of patch.rows){
  if(ids.has(id))invalid();ids.add(id);
  const current=rows.get(id);
  if((current&&!allowed(p,current.row.sub))||(after&&!allowed(p,after.row.sub))||(before&&!allowed(p,before.row.sub)))deny();
  if(!eq(current?canonical(entry.parse(current)):null,before?canonical(before):null))conflict();
  if(!owns(p)&&!(teacherAdds&&!before&&after)&&(!before||!after||!eq(fixed(before.row),fixed(after.row))))deny();
  if(before&&after&&before.row.sub!==after.row.sub)
   reject(422,'학생 설정의 수강 과목 수정·삭제에서 과목을 변경해 주세요.');
  if(before?.row.camp||after?.row.camp){
   if(!before||!after||!before.row.camp||!eq({...before.row,marks:{}},{...after.row,marks:{}}))deny();
   const info=b.camps?.find(c=>c.id===before.row.camp .key);
   if(!info)conflict();
   for(const [d,mark] of Object.entries(after.row.marks)){
    if(mark===before.row.marks[d])continue;
    if(isClosed(b,info.sub,d))reject(422,'휴원일에는 특강 출결을 기록할 수 없어요.');
    if(mark==='o'&&(info.makeup==='none'||info.makeup==='period'&&(kstDay()>info.to||info.ended&&kstDay()>=info.ended)))
     reject(422,'이 특강은 현재 보강 완료 처리할 수 없어요.')
   }
   for(const k of after.bookings)if(!before.bookings.some(o=>eq(o,k))&&
    (info.makeup==='none'||info.makeup==='period'&&(k.date>info.to||info.ended&&k.date>=info.ended)))
     reject(422,'특강의 보강 가능 기간을 확인해 주세요.')
  }
  if(before&&!patch.initial)preserveBeforePatch(b,before.row,after?.row??null);
  if(!after){rows.delete(id);continue}
  const r=after.row;
  if(r.id!==id||at(r,r.start)<0||Object.values(r.times).some(m=>m+r.duration>1440)||Object.values(r.special).some(m=>m+r.duration>1440))invalid();
  if(Object.keys(r.marks).some(d=>!onDay(r,d)))invalid();
  if(!patch.initial&&!r.withdrawn){
   const old=before?.row;
   if(!eq(old?.alerts,r.alerts))alarmChanges.push({r,before:old?lessonRules(old):[]});
   if(old&&r.end&&(!old.end||r.end<old.end)){
    const end=r.end;
    r.end=old.end;
    endRegular(r,end)
   }
   if(old&&(!eq(old.times,r.times)||!eq(old.special,r.special)||old.duration!==r.duration)){
    const dates=[...new Set([...Object.keys(old.special),...Object.keys(r.special),...Object.keys(old.times),...Object.keys(r.times)])]
     .filter(d=>old.special[d]!==r.special[d]||old.times[d]!==r.times[d]).sort();
    for(const d of dates){
     if(old.special[d]!==r.special[d]&&onDay(r,d)&&campOverride(b,r,d))
      reject(422,d+' 특강으로 조정된 수업이에요. 특강 시간표에서 정규수업 조정을 확인해 주세요.')
    }
    roomChecks.push({r,from:old.duration!==r.duration?nextWeekday(kstDay()>r.start?kstDay():r.start,r.w):dates[0]||r.start})
   }
  }
  // A moved video is recorded on its actual date, never on the backing weekday.
  for(const [day,state] of Object.entries(r.videoMarks||{})){
   if(state!==before?.row.videoMarks?.[day])videoChanges.push({row:r,day,wasSeparate:!!before?.row.videoMarks?.[day]})
  }
  if(!patch.initial){
   guardClosedAttendance(b,before,after);
   checkCompletedEdits(before,after,today)
  }
  const dates=new Set        ();
  for(const k of after.bookings){
   if(k.id!==r.id||k.sub!==r.sub||k.name!==r.name||!['x','o'].includes(r.marks[k.from])||dates.has(k.from))invalid();
   dates.add(k.from);
   if(!before?.bookings.some(o=>eq(o,k))){if(k.length!==r.duration||r.provisional)invalid();changed.push(k)}
  }
  if(!before&&after&&!r.withdrawn)newRegular.push(r);
  rows.set(id,after)
 }
 const values=Array.from(rows.values());
 if((patch.enroll?.roomChoices||patch.roomChoices)?.some(c=>c.room!==null)&&newRegular.length)captureOriginal(b,newRegular[0].sub);
 b.db=values.map(e=>e.row);b.bookings=values.flatMap(e=>e.bookings);
 if(patch.enroll){
  const {group,link}=patch.enroll,added=newRegular.filter(r=>r.family===group);
  if(!added.length||added.length!==newRegular.length||patch.rows.length!==added.length||patch.rooms.length)invalid();
  const r=added[0];
  if(added.some(x=>x.name!==r.name||x.sub!==r.sub||x.tag!==r.tag||x.once!==r.once))invalid();
  const addedIds=new Set(added.map(x=>x.id));
  const kst=kstDay(),target=link===null?null:b.db.find(x=>x.id===link&&!addedIds.has(x.id)&&allowed(p,x.sub));
  if(link!==null&&(!target||target.camp||!currentRegistration(target,kst)||(!r.once&&!target.once&&target.sub===r.sub)||target.name!==r.name))conflict();
  let alreadyEnrolled=false;
  if(target){
   const current=related(b,target).filter(x=>enrolled(x,kst));
   alreadyEnrolled=current.some(x=>!addedIds.has(x.id));
   if(!r.once&&current.some(x=>x.sub===r.sub&&!addedIds.has(x.id)))reject(422,'이미 수강 중인 과목이에요. 기존 요일을 수정해 주세요.');
   const targetRows=registration(b,target);
   if(ambiguous(targetRows))reject(422,'동명이인 등록을 먼저 확인해 주세요.');
   const studentKey=target.studentKey||uuid();
   for(const row of targetRows)linkSeatIdentity(b,row,studentKey);
   for(const row of added)row.studentKey=studentKey;
   for(const row of added){if(target.tag)row.tag=target.tag;else delete row.tag;if(!row.countDay&&target.countDay)row.countDay=target.countDay}
  }else{
   const same=b.db.filter(x=>!x.camp&&!addedIds.has(x.id)&&!x.withdrawn&&(!x.end||x.end>kst)&&x.name===r.name&&(!teacherAdds||allowed(p,x.sub)));
   if(same.length&&(!r.tag||same.some(x=>x.tag===r.tag)))reject(422,'같은 이름이 이미 있어요. 다른 구분 표시를 입력하거나 기존 학생을 선택해 주세요.');
   const studentKey=uuid();for(const row of added)row.studentKey=studentKey
  }
  if(patch.enroll.roomChoices!==undefined)enrollRooms(b,added,patch.enroll.roomChoices);
  if(!r.once)logEnrollment(b,r,alreadyEnrolled?'add':'new',added.map(x=>x.start).sort()[0]);
 }
 if(patch.roomChoices!==undefined)enrollRooms(b,newRegular,patch.roomChoices);
 if(!patch.initial&&patch.roomChoices===undefined&&patch.enroll?.roomChoices===undefined)
  checkUnspecifiedRooms(b,newRegular);
 if(!patch.initial){
  for(const {r,before} of alarmChanges)guardAlarmChanges(b,r,before);
  for(const r of newRegular){
   protectVideoAttendance(b,r);
   checkRoom(b,r,r.start)
  }
  for(const {r,from} of roomChecks)checkRoom(b,r,from)
 }
 for(const {row:r,day,wasSeparate} of videoChanges){
  if(r.withdrawn||weekday(day)===6||!lessonRules(r).some(a=>videoOn(r,a,day)))
   reject(422,'이 날짜에 배정된 개별 일정이 없어요. 시간표를 다시 확인해 주세요.');
  const group=registration(b,r).filter(x=>!x.withdrawn);
  if(!wasSeparate&&group.some(x=>onDay(x,day)&&campOverride(b,x,day)?.mode!=='skip'))reject(422,'등원 수업이 있는 날은 등원 수업 줄에 출결을 기록해 주세요.');
  if(group.some(x=>x.id!==r.id&&x.videoMarks?.[day]&&lessonRules(x).some(a=>videoOn(x,a,day))))conflict()
 }
 if(!patch.initial){
  if(priorClosures)for(const k of b.bookings){
   if(k.date>=today&&rows.get(k.id)?.row.marks[k.from]==='x'&&
      !isClosed(priorClosures,k.sub,k.date)&&isClosed(b,k.sub,k.date))
    reject(422,k.date+'에 보강 예약이 있어요. 예약을 옮기거나 취소한 뒤 휴원일을 등록해 주세요.')
  }
  if(priorClosures||patch.rooms.length)checkRoomPolicy(b,priorClosures,patch.rooms,today);
  for(const k of changed)checkBooking(b,k);
  for(const {before,after} of patch.rows)if(after&&!after.row.camp&&!after.row.withdrawn){
   const r=after.row,old=before?.row;
   // Check only seats reopened by THIS change. Compare the final schedule,
   // so an absence reversal and its booking cancellation remain atomic.
   if(old)for(const d of Object.keys(old.marks)){
    if(absentOn(old,d)&&!absentOn(r,d)&&onDay(r,d)&&!isClosed(b,r.sub,d))
     checkRoom(b,r,d,false,true)
   }
   if(!old||!eq(r.special,old.special)||!eq(r.times,old.times)||r.duration!==old.duration||
      r.w!==old.w||r.start!==old.start||r.end!==old.end||r.provisional!==old.provisional){
    checkExistingMakeups(b,r,old,rows)
   }
  }
 }
 return b
}
function canonical(value      ){
 for(const f of ['marks','handled','notes','memoLog','videoMarks','special']         ){
  const v=value.row[f];
  if(v)value.row[f]=Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0))         ;
 }
 value.bookings.sort((a,b)=>a.date.localeCompare(b.date)||a.from.localeCompare(b.from));
 return value
}

function studentGroup(r    ){
 return r.once?'single'+r.id:r.family||((r.source?'canva:':'local:')+r.sub+':'+r.name)
}
const kstDay=()=>new Date(Date.now()+9*3600000).toISOString().slice(0,10);
const currentRegistration=(r    ,day       )=>!r.withdrawn&&(!r.end||r.end>day);
const enrolled=(r    ,day       )=>!r.once&&currentRegistration(r,day);
function sameRegistration(x    ,r    ){
 return x.sub===r.sub&&studentGroup(x)===studentGroup(r)&&x.name===r.name&&x.studentKey===r.studentKey
}
function registration(b     ,r    ){
 return b.db.filter(x=>sameRegistration(x,r))
}
function related(b     ,r    ){
 return r.studentKey?b.db.filter(x=>!x.camp&&x.studentKey===r.studentKey):registration(b,r)
}
function ambiguous(candidates      ){
 return candidates.some((r,i)=>candidates.slice(i+1).some(o=>r.w===o.w&&r.start<(o.end||'9999')&&o.start<(r.end||'9999')))
}
function logEnrollment(b     ,r    ,kind               ,firstOn        ){
 (b.enrollmentEvents??=[]).push({day:kstDay(),name:r.name,tag:r.tag,sub:r.sub,kind,studentKey:r.studentKey,firstOn})
}
function teacherWelcome(b     ,p       ,today       ){
 const latest=new Map                        ();
 for(const event of b.enrollmentEvents||[])if(event.studentKey&&allowed(p,event.sub)){
  latest.set(event.studentKey+'/'+event.sub,event)
 }
 const grouped=new Map              (),firstLessons=new Map               ();
 for(const r of b.db){
  if(!r.studentKey||!allowed(p,r.sub)||r.once||r.withdrawn||r.camp)continue;
  const key=r.studentKey+'/'+r.sub;
  if(!latest.has(key))continue;
  // Do not count a weekday that ended before its first occurrence.
  let first=nextWeekday(r.start,r.w);
  // A closure before the first class should not consume the welcome week.
  for(let n=0;n<54&&(!r.end||first<r.end)&&isClosed(b,r.sub,first);n++)first=offsetDay(first,7);
  if(r.end&&first>=r.end)continue;
  if(first<(firstLessons.get(key)||'9999'))firstLessons.set(key,first);
  if(enrolled(r,today)){
   const items=grouped.get(key)||[];items.push(r);grouped.set(key,items)
  }
 }
 return [...grouped].flatMap(([key,rows])=>{
  const event=latest.get(key);
  if(!event||(event.kind!=='new'&&event.kind!=='add'))return [];
  rows.sort((a,b)=>a.start.localeCompare(b.start)||a.id-b.id);
  const firstOn=firstLessons.get(key);
  if(!firstOn)return [];
  const until=new Date(Date.parse(firstOn)+7*86400000).toISOString().slice(0,10);
  if(until<=today)return [];
  return [{ids:rows.map(r=>r.id),sub:rows[0].sub,firstOn,until}]
 }).sort((a,b)=>a.firstOn.localeCompare(b.firstOn)||a.sub-b.sub)

}
// Corrections keep row IDs and referential links. Validation runs on the
// complete school book, and a failed correction never reaches the write.
function transferSubject(b     ,rows      ,dest       ){
 const ids=new Set(rows.map(r=>r.id));
 for(const r of rows){
  for(const day of [...Object.keys(r.marks),...Object.keys(r.videoMarks||{})]){
   if(!isClosed(b,r.sub,day)&&isClosed(b,dest,day))reject(422,day+'에 출결이 있지만 새 과목은 휴원일이에요. 휴원일을 확인해 주세요.')
  }
  if(!r.camp&&!r.once&&!r.family)r.family=studentGroup(r);
  r.sub=dest
 }
 const affected=b.bookings.filter(k=>ids.has(k.id));
 for(const k of affected)k.sub=dest;
 for(const r of rows)if(!r.camp&&!r.withdrawn)checkRoom(b,r,r.start);
 for(const k of affected)if(k.date>=kstDay())checkBooking(b,k)
}
function correctEnrollment(b     ,p       ,row    ,change                                                                                  ){
 if(!owns(p))deny();
 const rows=registration(b,row),ids=new Set(rows.map(r=>r.id)),oldSub=row.sub;
 if(ambiguous(rows)||rows.some(r=>r.withdrawn||r.camp))reject(422,'같은 이름의 등록이나 퇴원 기록이 겹쳐요. 학생 구분을 먼저 확인해 주세요.');
 const dest=change.kind==='correctSubject'?change.sub:undefined;
 if(b.db.some(x=>x.camp&&x.camp.mode!=='keep'&&(x.sub===oldSub||x.sub===dest)&&sameLearner(x,row)&&x.camp.dates.some(d=>rows.some(r=>onDay(r,d)))))
  reject(422,'특강에서 조정 중인 정규수업이에요. 특강 시간표에서 해당 배정을 먼저 확인해 주세요.');
 const events=b.enrollmentEvents||[];
 const latest=!row.once&&row.studentKey?events.findLast(e=>e.studentKey===row.studentKey&&e.sub===oldSub):undefined;
 const enrollment=latest&&['new','add'].includes(latest.kind)?latest:undefined;
 if(dest===undefined){
  if(b.bookings.some(k=>ids.has(k.id))||rows.some(r=>[r.marks,r.videoMarks,r.notes,r.memoLog,r.handled].some(o=>Object.keys(o||{}).length)))
   reject(422,'출결·보강·메모 또는 알림 처리 기록이 있어요. 기록을 보호하기 위해 잘못 등록한 수강을 삭제할 수 없어요. 과목 변경은 가능해요.');
  b.db=b.db.filter(r=>!ids.has(r.id));
  if(enrollment)b.enrollmentEvents=events.filter(e=>e!==enrollment)
 }else{
  if(!allowed(p,dest)||dest===oldSub)reject(422,'변경할 과목을 선택해 주세요.');
  const others=b.db.filter(x=>x.sub===dest&&!x.camp&&!x.withdrawn&&!ids.has(x.id));
  if(others.some(x=>sameLearner(x,row)&&!x.once&&!row.once&&rows.some(r=>r.start<(x.end||'9999')&&x.start<(r.end||'9999'))))
   reject(422,'이 학생은 이미 해당 과목에 등록되어 있어요. 기존 수강 과목을 확인해 주세요.');
  if(others.some(x=>x.name===row.name&&(x.tag||'')===(row.tag||'')&&!sameLearner(x,row)&&currentRegistration(x,kstDay())))
   reject(422,'같은 이름의 학생이 있어요. 학생 구분 표시를 먼저 입력해 주세요.');
  transferSubject(b,rows,dest);
  if(enrollment)enrollment.sub=dest
 }
 return b
}
function manageStudent(b     ,p       ,id       ,change                              ){
 if(change.kind==='erasePast'){
  if(!owns(p))deny();
  const item=b.pastCourses?.find(x=>x.key===change.key&&x.rows.some(r=>r.id===id));
  if(!item)conflict();
  if(item.kept&&b.db.some(r=>r.withdrawn&&item.rows.some(a=>a.id===r.id&&a.sub===r.sub&&sameRegistration(a,r))))
    reject(422,'남은 보강을 완료한 후 보관 기록을 삭제할 수 있어요.');
  b.pastCourses=b.pastCourses .filter(x=>x.key!==item.key);
  return b
 }
 const row=b.db.find(r=>r.id===id);
 if(!row)conflict();
 if(row.camp||!allowed(p,row.sub))deny();
 if(change.kind==='finish'){
  if(!row.withdrawn||row.marks[change.from]!=='x')invalid();
  const k=b.bookings.find(k=>k.id===id&&k.from===change.from);
  if(isClosed(b,row.sub,change.waive?change.from:k?.date||change.from))reject(422,'휴원일에는 보강을 완료할 수 없어요. 휴원 설정과 예약을 확인해 주세요.');
  if(!change.waive)checkCompletion(change.from,k,kstDay());
  const saved=b.pastCourses?.slice().reverse().find(x=>x.kept&&x.sub===row.sub&&x.rows.some(a=>a.id===row.id&&a.marks[change.from]==='x'&&sameRegistration(a,row)));
  if(saved){
   saved.rows.find(a=>a.id===id) .marks[change.from]=change.waive?'n':'o';
   saved.bookings=saved.bookings.filter(a=>a.id!==id||a.from!==change.from);
   if(k&&!change.waive)saved.bookings.push({...k})
  }
  delete row.marks[change.from];
  delete row.special[change.from];
  b.bookings=b.bookings.filter(k=>k.id!==id||k.from!==change.from);
  if(!Object.keys(row.marks).length)b.db=b.db.filter(r=>r.id!==id);
  return b
 }
 if(row.withdrawn)invalid();
 if(['correctSubject','removeEnrollment','withdraw','rename','endWeekday'].includes(change.kind))captureOriginal(b,row.sub);
 if(change.kind==='correctSubject'||change.kind==='removeEnrollment')return correctEnrollment(b,p,row,change);
 if(change.kind==='endWeekday'){
  if(!owns(p)&&p.role!=='teacher')deny();
  if(!onDay(row,change.from))reject(422,'선택한 날짜에 등록된 수업이 없어요.');
  if(Object.keys(row.marks).some(d=>d>=change.from)||b.bookings.some(k=>k.id===id&&k.from>=change.from))
   reject(422,'이 날짜 이후에 출결이나 보강 기록이 있어요. 기록이 없는 날짜를 선택해 주세요.');
  endRegular(row,change.from);
  return b
 }
 if(change.kind==='countDay'){
  if(!owns(p))deny();
  for(const r of related(b,row))if(r.sub===row.sub)r.countDay=change.day;
  return b
 }
 if(change.kind==='link'||change.kind==='separate'||change.kind==='unseparate'){
  if(!owns(p))deny();
  const other=b.db.find(r=>r.id===change.other);
  const kst=kstDay();
  if(!other||other.camp||other.id===row.id||!enrolled(other,kst)||!enrolled(row,kst)||other.name!==row.name)invalid();
  if(!allowed(p,other.sub))deny();
  const left=related(b,row),right=related(b,other);
  if(left.includes(other)||right.includes(row))conflict();
  const pairs=b.separateStudents||[];
  const prior=pairs.findIndex(([a,c])=>a===row.studentKey&&c===other.studentKey||c===row.studentKey&&a===other.studentKey);
  if(change.kind==='unseparate'){
   if(prior<0)conflict();
   pairs.splice(prior,1);
   if(!pairs.length)delete b.separateStudents;
   return b
  }
  if(prior>=0)reject(422,'이미 동명이인으로 구분한 두 등록입니다. 학생별 수강 관리에서 구분을 먼저 해제해 주세요.');
  if(ambiguous(registration(b,row))||ambiguous(registration(b,other)))
   reject(422,'한 과목에 같은 요일의 등록이 겹칩니다. 수업 일정을 먼저 확인해 주세요.');
  if(change.kind==='separate'){
   // Only the two confirmed identities are distinct. New namesakes need a new decision.
   const a=row.studentKey||uuid(),c=other.studentKey||uuid();
   if(!row.studentKey)for(const r of left)linkSeatIdentity(b,r,a);
   if(!other.studentKey)for(const r of right)linkSeatIdentity(b,r,c);
   (b.separateStudents??=[]).push(a<c?[a,c]:[c,a]);
   return b
  }
  if(left.some(x=>enrolled(x,kst)&&right.some(y=>enrolled(y,kst)&&y.sub===x.sub)))reject(422,'두 등록에 같은 과목이 있어요. 학생을 다시 확인해 주세요.');
  const studentKey=row.studentKey||other.studentKey||uuid();
  const former=new Set([...left,...right].map(r=>r.studentKey).filter(Boolean));
  // If a third class is linked later, keep the existing distinctions and camp lessons.
  if(pairs.length&&former.size>1){
   const seen=new Set        (),remapped                  =[];
   for(const [a,c] of pairs){
    const x=former.has(a)?studentKey:a,y=former.has(c)?studentKey:c;
    const pair                =x<y?[x,y]:[y,x],token=pair.join('/');
    if(x!==y&&!seen.has(token)){seen.add(token);remapped.push(pair)}
   }
   b.separateStudents=remapped
  }
  for(const r of b.db)if(r.camp&&r.studentKey&&former.has(r.studentKey))linkSeatIdentity(b,r,studentKey);
  for(const event of b.enrollmentEvents||[])if(event.studentKey&&former.has(event.studentKey))event.studentKey=studentKey;
  // Link identities without changing the counting period for any course.
  for(const r of [...left,...right])linkSeatIdentity(b,r,studentKey);
  return b
 }

 const candidates=registration(b,row);
 const ids=new Set(candidates.map(r=>r.id));
 if(change.kind==='rename'){
  if(ambiguous(candidates))reject(422,'겹치는 동명이인 등록이 있어요. 시간표를 먼저 확인해 주세요.');
  const tag=change.tag===undefined?row.tag:change.tag||undefined;
  if((change.name!==row.name||tag!==row.tag)&&b.db.some(r=>r.sub===row.sub&&r.name===change.name&&(r.tag||undefined)===tag&&!ids.has(r.id)&&!r.withdrawn&&(!r.end||r.end>kstDay())&&(!r.studentKey||r.studentKey!==row.studentKey)))reject(422,'같은 이름과 구분 표시가 있어요. 다른 구분 표시를 입력해 주세요.');
  for(const x of b.db)if(x.camp&&x.sub===row.sub&&sameLearner(row,x))ids.add(x.id);
  for(const r of b.db.filter(x=>ids.has(x.id))){
   if(!r.once&&!r.family)r.family=studentGroup(r);
   r.name=change.name;if(tag)r.tag=tag;else delete r.tag
  }
  for(const k of b.bookings)if(ids.has(k.id))k.name=change.name;
 }else{
  if(ambiguous(candidates))reject(422,'겹치는 동명이인 등록이 있어요. 시간표를 먼저 확인해 주세요.');
  const kst=kstDay();
  if(candidates.some(r=>enrolled(r,kst))){
   const remain=related(b,row).some(r=>!ids.has(r.id)&&enrolled(r,kst));
   const uncertain=b.db.some(r=>r.name===row.name&&(r.tag||undefined)===(row.tag||undefined)&&!ids.has(r.id)&&enrolled(r,kst)&&(!row.studentKey||!r.studentKey));
   logEnrollment(b,row,remain?'drop':uncertain?'review':'exit')
  }
  if(!owns(p)&&!change.keep&&candidates.some(r=>Object.values(r.marks).includes('x')))deny();
  (b.pastCourses??=[]).push(pastCourse.parse({key:uuid(),sub:row.sub,title:b.settings[row.sub].name,day:kst,kept:change.keep,
    rows:candidates,bookings:b.bookings.filter(k=>ids.has(k.id))}));
  const retained=new Map            ();
  if(change.keep)for(const r of candidates){
   const marks=Object.fromEntries(Object.entries(r.marks).filter(([,v])=>v==='x'));
   const dates=Object.keys(marks).sort();
   if(!dates.length)continue;
   retained.set(r.id,{
    id:r.id,name:r.name,tag:r.tag,sub:r.sub,w:r.w,start:dates[0],end:null,duration:r.duration,
    times:{[dates[0]]:at(r,dates[0])},special:Object.fromEntries(dates.slice(1).map(d=>[d,at(r,d)])),marks,
    once:r.once, family:r.family||studentGroup(r),studentKey:r.studentKey,countDay:r.countDay,withdrawn:true
   })
  }
  b.db=b.db.flatMap(r=>ids.has(r.id)?(retained.has(r.id)?[retained.get(r.id) ]:[]):[r]);
  b.bookings=b.bookings.filter(k=>!ids.has(k.id)||retained.get(k.id)?.marks[k.from]==='x')
 }
 return b
}

const offsetDay=(d       ,n       )=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
const weekday=(d       )=>new Date(d).getUTCDay();
const nextWeekday=(d       ,w       )=>offsetDay(d,(w+7-weekday(d))%7);
const memoVideoPositions=new Set(['0:540','0:687','2:213','2:387','2:687','2:754','4:213','4:387','4:540','4:687','6:213','6:387','6:542','6:687','6:754','8:213','8:390','8:687']);
function lessonRules(r    )                           {
 const source=r.source?.cells?.find(c=>memoVideoPositions.has(c.c+':'+c.y));
 return r.alerts??(source?[{id:'video',kind:'video',start:(source.h+12)*60,offset:-5,text:'개별 일정을 준비해 주세요.',sound:true}]:[])
}
function videoOn(r    ,a                                   ,d       ){
 const base=offsetDay(d,-(a.move||0));
 return a.kind==='video'&&a.start!=null&&weekday(d)!==6&&r.start<=base&&r.w===weekday(base)&&(a.independent||!r.end||base<r.end)&&(!a.date||a.date===d)&&(!a.from||a.from<=d)&&(!a.until||d<a.until)&&!a.skip?.includes(d)
}
// A rule can be anchored on another weekday without creating a classroom enrollment.
                                                  
function videoWindow(r    ,a          ){
 const move=a.move??0,min=[offsetDay(r.start,move),a.from||'',a.date||''].sort().at(-1) ;
 const end=[r.end&&!a.independent?offsetDay(r.end,move):'9999',a.until||'9999',a.date?offsetDay(a.date,1):'9999'].sort()[0];
 return {min,end,w:(r.w+move+7)%7};
}
function overlappingVideo(r    ,a          ,x    ,y          ){
 if(y.kind!=='video'||y.start!==a.start||a.start==null)return '';
 const left=videoWindow(r,a),right=videoWindow(x,y);
 if(left.w!==right.w)return '';
 const end=left.end<right.end?left.end:right.end;
 let day=nextWeekday(left.min>right.min?left.min:right.min,left.w);
 const skipped=new Set([...(a.skip||[]),...(y.skip||[])]);
 while(day<end&&skipped.has(day))day=offsetDay(day,7);
 return day<end&&videoOn(r,a,day)&&videoOn(x,y,day)?day:''
}
// Keep the original video window on its existing row. Dates, references and historical marks stay stable.
function endRegular(r    ,end       ){
 protectLater(r,end);
 const rules=lessonRules(r);
 if(rules.some(a=>a.kind==='video'&&!a.independent)){
  r.alerts=rules.map(a=>{
   if(a.kind!=='video'||a.independent)return a;
   if(a.date&&!videoOn(r,a,a.date))return a;
   const until=r.end&&!a.date?videoWindow(r,a).end:a.until;
   return {...a,independent:true,...(until?{until}:{})}
  })
 }
 r.end=end
}
function isClosed(b     ,sub       ,d       ){
 return (b.closures||[]).some(c=>c.start<=d&&d<=c.end&&(c.sub===undefined||c.sub===sub))||
  (!!holidayBaseline[+d.slice(0,4)]?.some(([md])=>d.slice(5)===md)||!!cachedDays.get(b.settings)?.has(d))&&!b.holidayOpenDays?.includes(d)
}
function started(d       ,t       ){
 const today=kstDay();
 return d<today||d===today&&t<Math.floor((Date.now()+9*3600000)/60000)%1440
}
function validateVideo(b     ,r    ,rule          ,d       ){
 if(weekday(d)===6)reject(422,'토요일에는 개별 일정을 배정하지 않아요.');
 if(rule.start==null||started(d,rule.start))reject(422,'아직 시작하지 않은 날짜와 시간을 선택해 주세요.');
 if(rule.start+rule.offset<0||rule.start+rule.offset>=1440)reject(422,'같은 날에 알림을 받을 수 있는 시각을 선택해 주세요.');
 if(isClosed(b,r.sub,d))reject(422,'선택한 날은 휴원일이에요. 다른 날짜를 골라 주세요.');
 if(!videoOn(r,rule,d))reject(422,'배정할 수 있는 수업 날짜를 다시 확인해 주세요.');
 let collision='';
 for(const x of b.db){
  if(x.withdrawn)continue;
  for(const other of lessonRules(x)){
   if(x===r&&other===rule)continue;
   const overlap=overlappingVideo(r,rule,x,other);
   if(overlap&&(!collision||overlap<collision))collision=overlap
  }
 }
 if(collision)reject(422,collision+' 이 시간에 이미 배정된 개별 일정이 있어요. 다른 시간을 골라 주세요.');
 for(const k of b.bookings){
  if(k.start>rule.start||rule.start>=k.start+k.length||!videoOn(r,rule,k.date))continue;
  const owner=b.db.find(x=>x.id===k.id);
  if(owner&&sameLearner(owner,r))reject(422,k.date+' 이 학생의 보강과 개별 일정 시간이 겹쳐요. 다른 시간을 골라 주세요.')
 }
}
// A date-only attendance mark must not transfer to a new lesson after a cancellation.
// Preserve it on time edits and when another occurrence on that day still exists.
function reconcileVideoMarks(r    ,previous            ){
 if(!r.videoMarks)return;
 for(const d of Object.keys(r.videoMarks)){
  if(d<kstDay())continue;
  const had=previous.some(a=>videoOn(r,a,d)),has=lessonRules(r).some(a=>videoOn(r,a,d));
  if(had!==has)delete r.videoMarks[d]
 }
 if(!Object.keys(r.videoMarks).length)delete r.videoMarks
}
function guardAlarmChanges(b     ,r    ,previous            ){
 const timing=(a          )=>[a.kind,a.start,a.move||0,a.date||'',a.from,a.until,a.skip,a.independent];
 for(const a of lessonRules(r)){
  if(a.kind!=='video')continue;
  const old=previous.find(o=>o.id===a.id);
  if(old&&eq(timing(old),timing(a)))continue;
  if(old?.kind==='video')reject(422,'기존 개별 일정의 시간 변경은 개별 일정표에서 해 주세요.');
  const win=videoWindow(r,a);
  let d=a.date||nextWeekday(win.min>kstDay()?win.min:kstDay(),win.w);
  if(!a.date){
   while(a.skip?.includes(d))d=offsetDay(d,7);
   a.from=d
  }
  validateVideo(b,r,a,d)
 }
 if(previous.some(old=>old.kind==='video'&&!lessonRules(r).some(a=>a.kind==='video'&&a.id===old.id)))
  reject(422,'개별 일정을 취소하려면 개별 일정표에서 학생 이름을 눌러 주세요.');
 reconcileVideoMarks(r,previous)
}
function assignVideo(b     ,p       ,id       ,day       ,time       ,repeat        ){
 const target=b.db.find(r=>r.id===id);
 if(!target||target.camp||!allowed(p,target.sub)||!(owns(p)||p.role==='teacher'&&target.sub===0))deny();
 if(weekday(day)===6)reject(422,'토요일에는 개별 일정을 배정하지 않아요.');
 const today=kstDay();
 if(time<5)reject(422,'개별 일정 시작 시각은 오전 12시 5분 이후로 선택해 주세요.');
 if(!enrolled(target,today))reject(422,'현재 수강 중인 학생의 정규 수업을 선택해 주세요.');
 const group=registration(b,target).filter(r=>enrolled(r,today));
 if(ambiguous(group))reject(422,'같은 요일에 등록이 겹쳐요. 학생 구분을 먼저 확인해 주세요.');
 if(!group.some(r=>r.start<=day&&(!r.end||r.end>day)))reject(422,'학생의 수강 기간 안에서 날짜를 선택해 주세요.');
 const anchors=group.flatMap(r=>{
  const forward=nextWeekday(day,r.w),other=forward===day?[forward]:[offsetDay(forward,-7),forward];
  return other.filter(d=>onDay(r,d)).map(d=>({r,d,move:(Date.parse(day)-Date.parse(d))/86400000}))
 }).sort((a,b)=>{
  if(repeat){
   const endA=a.r.end?offsetDay(a.r.end,a.move):'9999',endB=b.r.end?offsetDay(b.r.end,b.move):'9999';
   if(endA!==endB)return endB.localeCompare(endA)
  }
  return Math.abs(a.move)-Math.abs(b.move)||a.r.id-b.r.id;
 });
 const choice=anchors[0];
 if(!choice)reject(422,'배정할 날짜에 연결할 정규 수업을 찾지 못했어요.');
 const {r,move}=choice;
 const rule          ={id:'v-'+uuid(),kind:'video',start:time,offset:-5,text:'개별 일정을 준비해 주세요.',sound:true,
  ...(move?{move}:{}),...(repeat?{from:day}:{date:day})};
 validateVideo(b,r,rule,day);
 const rules=lessonRules(r);
 if(rules.length>=200)reject(422,'이 학생의 알림 한도에 도달했어요. 기존 알림을 확인해 주세요.');
 r.alerts=[...rules,rule];
 reconcileVideoMarks(r,rules);
}
function editVideo(b     ,p       ,id       ,ruleId       ,day       ,repeat        ,c                                ){
 const r=b.db.find(r=>r.id===id);
 if(!r||r.camp||!allowed(p,r.sub)||!(owns(p)||p.role==='teacher'&&r.sub===0))deny();
 if(r.withdrawn)reject(422,'이미 종료된 등록이에요.');
 const previous=lessonRules(r),rules=previous.slice(),index=rules.findIndex(a=>a.id===ruleId&&videoOn(r,a,day));
 if(index<0)reject(422,'선택한 날짜의 개별 일정이 더 이상 없어요. 시간표를 다시 확인해 주세요.');
 const source=rules[index];
 if(started(day,source.start??0))reject(422,'이미 시작한 개별 일정은 변경하거나 취소할 수 없어요.');
 const recurring=!source.date&&!r.once;
 if(repeat&&!recurring)reject(422,'한 번만 잡힌 개별 일정이에요.');
 if(c.kind==='time'){
  if(weekday(day)===6)reject(422,'토요일에는 개별 일정을 배정하지 않아요.');
  if(c.time===source.start)reject(422,'현재와 다른 시작 시간을 입력해 주세요.');
  const {date:_date,from:_from,until,skip,...base}=source;
  const updated          ={...base,id:'v-'+uuid(),start:c.time,...(repeat?{from:day,...(until?{until}:{}),...(skip?.length?{skip}:{})}:{date:day})};
  rules.push(updated);
 }
 if(!recurring)rules.splice(index,1);
 else if(repeat){
  if(videoWindow(r,source).min>=day)rules.splice(index,1);
  else rules[index]={...source,until:day}
 }
 else{
  const skip=[...new Set([...(source.skip||[]),day])].sort();
  if(skip.length>200)reject(422,'이 반복 수업의 개별 변경 한도에 도달했어요.');
  rules[index]={...source,skip}
 }
 if(rules.length>200)reject(422,'이 학생의 알림 한도에 도달했어요.');
 r.alerts=rules;
 if(c.kind==='time')validateVideo(b,r,rules.at(-1) ,day);
 reconcileVideoMarks(r,previous);
}

// A registration may specify only the weekday and a room in that day's
// published layout. Resolve all IDs and student tokens on the server.
                                                            
function defaultRooms(sub       ,w       ){
 const count=sub===0?2:1;
 return Array.from({length:count},(_,i)=>({key:'default_'+sub+'_'+w+'_'+i,name:(i+1)+'교실',tone:i,limit:0}))
}
function publishedRoomLayout(b     ,r    ){
 const when=r.start<kstDay()?kstDay():r.start;
 const plan=b.roomPlans?.filter(p=>p.sub===r.sub&&!p.once&&!p.draft&&p.from<=when).sort((a,b)=>b.from.localeCompare(a.from))[0];
 const rooms=plan?.days.find(d=>d.w===r.w)?.rooms??defaultRooms(r.sub,r.w);
 return {when,plan,rooms}
}
function checkUnspecifiedRooms(b     ,added      ){
 for(const r of added){
  if(r.once||r.camp||r.withdrawn)continue;
  const {plan,rooms}=publishedRoomLayout(b,r);
  if(!plan||rooms.length===1)continue;
  const prior=plan.days.find(d=>d.w===r.w)?.seats.find(([n,,token])=>n===r.id&&token===roomToken(r));
  if(prior&&rooms.some(x=>x.key===prior[1]))continue;
  reject(409,'교실 배정 선택이 빠졌어요. 출석부를 새로고침한 뒤 새 요일의 교실을 선택해 주세요.')
 }
}
function enrollRooms(b     ,added      ,choices             ){
 if(!added.length){if(choices.length)invalid();return}
 const sub=added[0].sub;
 if(added.some(r=>r.once||r.sub!==sub||r.camp)||new Set(choices.map(x=>x.w)).size!==choices.length||
    new Set(added.map(r=>r.w)).size!==added.length)invalid();
 const all=b.roomPlans||[];
 const layout=(r    )=>publishedRoomLayout(b,r);
 // An unknown classroom is never inferred. Even a day with zero rooms must
 // explicitly acknowledge deferral; a single available room is automatic.
 for(const r of added)if(layout(r).rooms.length!==1&&!choices.some(c=>c.w===r.w))
  reject(422,'새로 추가한 요일의 교실을 선택해 주세요.');
 const work=choices.map(c=>{
  const rows=added.filter(x=>x.w===c.w);
  if(rows.length!==1)invalid();
  const r=rows[0];
  const {when,plan,rooms}=layout(r);
  if(c.version!==plan?.version||rooms.length===1||(c.room!==null&&!rooms.some(v=>v.key===c.room)))
    reject(409,'교실 배치가 바뀌었어요. 최신 시간표에서 등록할 교실을 다시 선택해 주세요.');
  return {r,when,plan,room:c.room,automatic:false}
 });
 // Store single-room assignments when a layout exists, so adding another
 // room later doesn't turn an already known seat into an unassigned one.
 for(const r of added){
  const {when,plan,rooms}=layout(r);
  if(rooms.length===1)work.push({r,when,plan,room:rooms[0].key,automatic:true})
 }
 const initial=work.filter(x=>!x.plan&&!x.automatic&&x.room!==null);
 let baseline                        ;
 if(initial.length){
  // Before the first saved layout, English uses the original left and
  // right columns. Keep those seats when materializing an explicit choice.
  const from=kstDay();
  const days=[1,2,3,4,5,6,0].map(w=>{
   const rooms=defaultRooms(sub,w),seats                                       =[];
   for(const row of b.db){
    if(row.sub!==sub||row.w!==w||row.once||row.camp||row.withdrawn||!row.source)continue;
    const cell=row.source.cells[0]||row.source;
    seats.push([row.id,rooms[cell.c%rooms.length].key,roomToken(row)])
   }
   return {w,rooms,seats}
  });
  baseline={sub,from,draft:false,once:false,version:uuid(),days,moves:[]}
 }
 const touched=new Set               ();
 function put(p              ,r    ,room       ){
  // A recycled numeric ID must never inherit another registration's seat.
  for(const d of p.days)d.seats=d.seats.filter(([n])=>n!==r.id);
  p.days.find(d=>d.w===r.w) .seats.push([r.id,room,roomToken(r)]);
  if(p!==baseline)touched.add(p)
 }
 for(const {r,when,plan,room} of work){
  if(!room)continue;
  const p=plan||baseline;
  if(p)put(p,r,room);
  // A previously scheduled future layout must not silently lose a new seat.
  // Carry it forward only when the exact room key still exists; never replace
  // a valid deliberate future assignment or guess a different classroom.
  for(const later of all){
   if(later.sub!==sub||later.draft||later.once||later.from<=when||!onDay(r,nextWeekday(later.from,r.w)))continue;
   const col=later.days.find(d=>d.w===r.w) ;
   if(col.seats.some(([id,key,token])=>id===r.id&&token===roomToken(r)&&col.rooms.some(c=>c.key===key)))continue;
   if(col.rooms.some(c=>c.key===room))put(later,r,room)
  }
 }
 for(const p of touched)p.version=uuid();
 if(baseline){
  // A draft created before the first explicit assignment must not be
  // silently rebased: that would allow it to overwrite the new seats.
  all.push(baseline)
 }
 if(baseline||touched.size){
  classroomHistory.parse(all);
  b.roomPlans=all
 }
}

// Linking subject registrations can change a legacy row's student key.
function linkSeatIdentity(b     ,r    ,studentKey       ){
 if(r.studentKey===studentKey)return;
 const prior=roomToken(r);
 r.studentKey=studentKey;
 const current=roomToken(r);
 for(const p of b.roomPlans||[])if(p.sub===r.sub){
  for(const d of p.days)for(const a of d.seats)if(a[0]===r.id&&a[2]===prior)a[2]=current;
  for(const m of p.moves)if(m.id===r.id&&m.token===prior)m.token=current
 }
}
function roomToken(r    ){return (r.studentKey||'local')+'_'+r.w+'_'+r.id}
function applyClassrooms(b     ,p       ,c                                 ){
 if(!owns(p))deny();
 const sub='sub' in c?c.sub:c.plan.sub;
 if(!allowed(p,sub)||!b.settings[sub])deny();
 if(c.mode==='pin'){
  if(b.originals?.some(a=>a.sub===sub))conflict();
  captureOriginal(b,sub);
  if(!b.originals?.some(a=>a.sub===sub))reject(422,'먼저 정규 수업을 등록해 주세요.');
  return
 }
 const all=b.roomPlans||[];
 const keep=all.filter(a=>a.sub!==sub||!a.draft);
 if(c.mode==='discard'){b.roomPlans=keep;return}
 const plan=c.plan;
 if(!plan.draft)invalid();
 const from=plan.from;
 if(from<kstDay())reject(422,'적용 시작일을 오늘 또는 이후로 지정해 주세요.');
 const prev=keep.filter(a=>a.sub===sub&&(a.once?plan.once&&a.from===from:a.from<=from))
  .sort((a,b)=>b.from.localeCompare(a.from)||Number(b.once)-Number(a.once))[0];
 if(prev?.version!==plan.base)reject(409,'기준 배치가 바뀌었어요. 최신 배치를 확인해 주세요.');
 const byId=new Map(b.db.map(r=>[r.id,r]));
 const moves=new Map(plan.moves.map(x=>[x.id,x]));
 function find(n       ,token       ,retainFuture=false){
  const r=byId.get(n);
  if(!r||r.sub!==sub||r.once||r.camp||r.withdrawn||roomToken(r)!==token||!onDay(r,nextWeekday(retainFuture&&!plan.once&&r.start>from?r.start:from,r.w)))
   reject(409,'수업 정보가 바뀌었어요. 변경된 시간표로 다시 열어 주세요.');
  return r
 }
 for(const d of plan.days)for(const [n,,token] of d.seats){
  const r=find(n,token,!moves.has(n));
  if((moves.get(n)?.w??r.w)!==d.w)invalid()
 }
 const changes=plan.moves.map(m=>{
  const r=find(m.id,m.token),start=nextWeekday(from,r.w),dest=nextWeekday(from,m.w);
  const was=plan.once?at(r,start):at({...r,special:{}},start);
  if(r.provisional||r.duration!==m.length||was!==m.was||m.time+r.duration>1440)
   reject(422,'기존 수업 시간과 수업 길이를 확인해 주세요.');
  if(plan.once&&(m.w!==r.w||start!==from))invalid();
  if(r.end&&r.end<=dest)reject(422,'종료된 수업은 이동할 수 없어요.');
  return {m,r,start,dest}
 });
 captureOriginal(b,sub);
 if(!b.originals?.some(a=>a.sub===sub))captureOriginal(b,sub,from);
 if(c.mode==='draft'){
  b.roomPlans=classroomHistory.parse([...keep,{...plan,version:uuid()}]);
  return
 }
 // Validate all source records before mutating the transaction-local book.
 const replacements=new Map            ();
 let free=b.db.reduce((n,x)=>Math.max(n,x.id),0);
 for(const {r,m,start,dest} of changes){
  const affected=(d       )=>plan.once?d===from:d>=start;
  if(Object.keys(r.marks).some(affected))reject(422,r.name+' 학생의 출결 기록이 있어요. 기록 이후로 적용일을 변경해 주세요.');
  if(!plan.once&&(Object.keys(r.special).some(affected)||Object.keys(r.times).some(d=>d>start)))
   reject(422,r.name+' 학생의 별도 시간 변경이 있어요. 기존 일정을 확인해 주세요.');
  if(plan.once){
   if(isClosed(b,sub,from)||campOverride(b,r,from))reject(422,'휴원 또는 특강 일정과 겹쳐요.');
   r.special[from]=m.time;continue
  }
  if(m.w===r.w){r.times[start]=m.time;continue}
  if(Object.keys(r.notes||{}).some(affected)||Object.keys(r.memoLog||{}).some(affected)||
    r.alerts?.some(x=>x.kind!=='video'&&x.date&&affected(x.date)))
   reject(422,r.name+' 학생에게 지정된 메모나 개별 알림이 있어요. 해당 날짜를 먼저 확인해 주세요.');
  const fresh    ={id:++free,name:r.name,sub,w:m.w,start:dest,end:r.end??null,duration:r.duration,once:false,
   times:{[dest]:m.time},special:{},marks:{},family:studentGroup(r)};
  for(const f of ['tag','studentKey','countDay','tint']         )if(r[f]!==undefined)Object.assign(fresh,{[f]:r[f]});
  const rules=r.alerts?.filter(x=>x.kind!=='video'&&!x.date);
  if(rules?.length)fresh.alerts=rules;
  endRegular(r,start);replacements.set(r.id,fresh)
 }
 if(free>2147483647||b.db.length+replacements.size>10000)reject(422,'수업 수를 확인해 주세요.');
 for(const x of replacements.values()){
  if(b.db.some(r=>!r.camp&&!r.once&&!r.withdrawn&&r.w===x.w&&r.sub===sub&&sameLearner(r,x)&&
   (!x.end||r.start<x.end)&&(!r.end||r.end>x.start)&&onDay(r,nextWeekday(r.start>x.start?r.start:x.start,r.w))))
    reject(422,x.name+' 학생의 같은 요일 정규 수업이 이미 있어요.');
  protectVideoAttendance(b,x);b.db.push(x)
 }
 for(const {r,dest} of changes)checkRoom(b,replacements.get(r.id)||r,dest,true,plan.once);
 for(const d of plan.days)for(const seat of d.seats){
  const fresh=replacements.get(seat[0]);
  if(fresh){seat[0]=fresh.id;seat[2]=roomToken(fresh)}
 }
 const saved={...plan,draft:false,moves:[],version:uuid()};
 delete saved.base;
 const others=all.filter(a=>a.sub!==sub||(a.draft?(!plan.version||a.version!==plan.version):a.once!==plan.once||a.from!==from));
 b.roomPlans=classroomHistory.parse([...others,saved])
}

function changeMemoSchedule(b     ,p       ,id       ,c                             ,today       ){
 const target=b.db.find(r=>r.id===id);
 if(!target||target.camp||!allowed(p,target.sub)||!['teacher','director'].includes(p.role))deny();
 if(target.withdrawn||c.from<today)reject(422,'오늘 이후의 수업을 선택해 주세요.');
 const group=registration(b,target).filter(r=>!r.withdrawn);
 const details={name:target.name,tag:target.tag,sub:target.sub};
 if(c.kind==='video'){
  if(!owns(p)&&target.sub!==0)reject(422,'개별 일정은 담당 선생님이나 원장님이 변경할 수 있어요.');
  if(weekday(c.to)===6)reject(422,'토요일에는 개별 일정을 배정하지 않아요.');
  if(c.to<today)reject(422,'변경할 날짜는 오늘 이후로 선택해 주세요.');
  const matches=group.flatMap(r=>lessonRules(r).filter(a=>videoOn(r,a,c.from)&&(!c.ruleId||r.id===id&&a.id===c.ruleId)).map(a=>({r,a})));
  if(matches.length!==1)reject(422,matches.length?'그날 개별 일정이 여러 건이에요. 개별 일정표에서 변경할 수업을 선택해 주세요.':'선택한 날짜에 개별 일정이 없어요. 기존 개별 일정 날짜를 확인해 주세요.');
  const {r,a}=matches[0],move=Math.round((Date.parse(c.to)-Date.parse(c.from))/86400000)+(a.move||0);
  if(started(c.from,a.start ))reject(422,'이미 시작한 개별 일정은 변경할 수 없어요.');
  if(Math.abs(move)>6)reject(422,'기존 수업 날짜에서 6일 이내의 새 날짜를 선택해 주세요.');
  if(c.repeat&&(a.date||r.once))reject(422,'한 번만 등록된 개별 일정이에요. 반복 수업을 바꾸려면 정기 수업 날짜를 골라 주세요.');
  if(c.to===c.from&&a.start===c.time)reject(422,'기존 개별 일정과 요일·시간이 같아요.');
  const previous=lessonRules(r),list=previous.slice(),index=list.findIndex(x=>x.id===a.id);
  if(a.date)list.splice(index,1);
  else if(c.repeat){
   if(videoWindow(r,a).min>=c.from)list.splice(index,1);
   else list[index]={...a,until:c.from}
  }
  else list[index]={...a,skip:[...new Set([...(a.skip||[]),c.from])]};
  const {date:_date,from:_from,until:_until,skip:_skip,...ruleBase}=a;
  const delta=Math.round((Date.parse(c.to)-Date.parse(c.from))/86400000);
  const skip=(a.skip||[]).filter(d=>d>=c.from).map(d=>offsetDay(d,delta));
  // The exclusive end is in occurrence dates, just like the exceptions.
  // Shift the boundary by the same amount to avoid adding an extra week.
  const until=c.repeat&&a.until?offsetDay(a.until,delta):undefined;
  list.push({...ruleBase,id:'v-'+uuid(),start:c.time,move,...(c.repeat?{from:c.to,...(until?{until}:{}),...(skip.length?{skip}:{})}:{date:c.to})});
  r.alerts=row.shape.alerts.parse(list);
  validateVideo(b,r,r.alerts .at(-1) ,c.to);
  reconcileVideoMarks(r,previous);
  return {...details,kind:c.kind,from:c.from,to:c.to,beforeTime:a.start,afterTime:c.time,repeat:c.repeat,...(until?{until}:{})}
 }
 if(target.once||!enrolled(target,today))reject(422,'현재 등록 중인 정규 수업을 선택해 주세요.');
 if(new Set(c.days).size!==c.days.length)invalid();
 const active=group.filter(r=>!r.once&&onDay(r,nextWeekday(c.from,r.w)));
 if(!active.length||ambiguous(group))reject(422,'이 학생의 정규 수업이나 동명이인 등록을 먼저 확인해 주세요.');
 const added=c.days.filter(w=>!active.some(r=>r.w===w)),removed=active.filter(r=>!c.days.includes(r.w));
 if(c.allTime&&c.time===undefined)invalid();
 for(const r of removed){
  const end=nextWeekday(c.from,r.w);
  if(Object.keys(r.marks).some(d=>d>=end)||Object.keys(r.special).some(d=>d>=end))
   reject(422,'종료할 요일에 출결이나 변경 시간이 남아 있어요. 해당 기록을 먼저 확인해 주세요.');
 }
 const regular=(r    ,d       )=>r.times[Object.keys(r.times).filter(x=>x<=d).sort().at(-1)??''];
 const before=active.map(r=>({w:r.w,time:regular(r,nextWeekday(c.from,r.w)),duration:r.duration})).sort((a,b)=>(a.w+6)%7-(b.w+6)%7);
 if(before.some(x=>!Number.isInteger(x.time)))reject(422,'기존 등원 시간이 비어 있어요. 시간표에서 먼저 확인해 주세요.');
 const existing=c.allTime?active.filter(r=>c.days.includes(r.w)&&regular(r,nextWeekday(c.from,r.w))!==c.time):[];
 if(!added.length&&!removed.length&&!existing.length)reject(422,'기존 정규 수업 요일과 시간이 같아요.');
 for(const r of existing){
  const start=nextWeekday(c.from,r.w);
  if(Object.keys(r.marks).some(d=>d>=start))reject(422,'변경할 요일에 이미 출결을 기록했어요. 마지막 기록 다음 날부터 적용해 주세요.');
  if(Object.keys(r.times).some(d=>d>start))reject(422,'변경할 요일에 이미 예약된 등원 시간 변경이 있어요. 적용 날짜를 확인해 주세요.');
 }
 const defaults=before[0],uniform=before.every(r=>r.time===defaults.time);
 if(added.length&&(!before.every(r=>r.duration===defaults.duration)||active.some(r=>r.provisional)))reject(422,'기존 수업 시간이 미확정이거나 요일별 수업 길이가 달라요. 개별 시간표에서 확인해 주세요.');
 if(added.length&&c.time===undefined&&!uniform)reject(422,'요일마다 등원 시간이 달라요. 새 요일의 등원 시간을 정해 주세요.');
 const t=c.time??defaults.time,n=defaults.duration;
 if(added.length&&(!Number.isInteger(t)||t<0||t+n>1440))reject(422,'새 등원 시간과 수업 길이를 확인해 주세요.');
 captureOriginal(b,target.sub);
 for(const r of removed)endRegular(r,nextWeekday(c.from,r.w));
 const ids=new Set(b.db.map(r=>r.id));let newId=1;
 const newWeekdays      =[];
 for(const w of [...added,...existing.map(r=>r.w)]){
  const start=nextWeekday(c.from,w),prior=existing.find(r=>r.w===w),length=prior?.duration??n;
  if(t+length>1440)reject(422,'새 등원 시간과 수업 길이를 확인해 주세요.');
  if(!prior&&group.some(r=>r.w===w&&(!r.end||r.end>start)))reject(422,'새 요일에 이미 예정된 시간표가 있어요.');
  const fresh    ={id:1,name:target.name,sub:target.sub,w,duration:length,start,end:null,once:false,times:{[start]:t},marks:{},special:{},family:studentGroup(target)};
  for(const field of ['tag','studentKey','countDay','tint']         )Object.assign(fresh,target[field]===undefined?{}:{[field]:target[field]});
  while(ids.has(newId))newId++;
  fresh.id=newId;ids.add(newId++);
  if(prior){prior.times[start]=t;prior.estimated=false;prior.provisional=false}
  else {protectVideoAttendance(b,fresh);b.db.push(fresh);newWeekdays.push(fresh)}
  checkRoom(b,prior||fresh,start,true)
 }
 if(c.roomChoices!==undefined)enrollRooms(b,newWeekdays,c.roomChoices);
 else checkUnspecifiedRooms(b,newWeekdays);
 const after=c.days.map(w=>{const prev=before.find(r=>r.w===w);return {w,time:prev&&!c.allTime?prev.time:t,duration:prev?.duration??n}}).sort((a,b)=>(a.w+6)%7-(b.w+6)%7);
 return {...details,kind:c.kind,from:c.from,before,after,added}
}

// Metadata stays outside the editable rows. The server records only schedule
// details after validation, alongside the same revision as the actual edit.
                                
                   
                                                                    
                                                                     
                                                       
  
                                                                                                                                                     
const updateEncoder=new TextEncoder();
const updateBytes=(text       )=>updateEncoder.encode(text).byteLength;

function withLessonUpdates(b     ,prior     ,input          ,p       ,ts       ,partial=false){
 const current=new Map(b.db.map(r=>[r.id,r]));
 const fresh               =[];
 function add(r    ,kind                     ,date       ,previous            ,next            ,repeat         ){
  if(!allowed(p,r.sub)||!date)return;
  fresh.push({id:r.id,sub:r.sub,kind,date,by:owns(p)?'director':'teacher',ts,previous,next,repeat:repeat||undefined})
 }
 const keys=(a       ={},b       ={})=>new Set([...Object.keys(a),...Object.keys(b)]);
 function compareAttendance(r    ,old    ,before          ,after          ){
  const slots=(list          )=>new Map(list.map(k=>[k.from,[k.date,k.start]              ]));
  const past=slots(before),currentSlots=slots(after);
  for(const d of new Set([...keys(old.marks,r.marks),...past.keys(),...currentSlots.keys()])){
   const prev=past.get(d),next=currentSlots.get(d),changed=!eq(prev,next);
   const absent=(x    )=>['x','o','n'].includes(x.marks[d]);
   if(changed||old.marks[d]!==r.marks[d]&&(absent(old)||absent(r)))
    add(r,'absence',d,changed?prev:undefined,next)
  }
  for(const d of keys(old.videoMarks,r.videoMarks)){
   if((old.videoMarks?.[d]==='x')!==(r.videoMarks?.[d]==='x'))add(r,'videoAbsence',d)
  }
 }
 function compareSchedule(r    ,old     ){
  if(r.withdrawn)return;
  if(!old){
   const first=nextWeekday(r.start,r.w);
   if(onDay(r,first))add(r,'start',first,undefined,[first,at(r,first)],!r.once);
   return
  }
  if(r.end!==old.end){
   if(r.end&&onDay(old,r.end))add(r,'end',r.end,[r.end,at(old,r.end)],undefined,!r.once);
   if(old.end&&onDay(r,old.end))add(r,'start',old.end,undefined,[old.end,at(r,old.end)],!r.once)
  }
  const fixed=new Set        ();
  for(const d of keys(old.times,r.times))if(old.times[d]!==r.times[d])fixed.add(nextWeekday(d,r.w));
  const dates=new Set(fixed);
  for(const d of keys(old.special,r.special))if(old.special[d]!==r.special[d])dates.add(d);
  for(const d of dates){
   if(!onDay(r,d)||!onDay(old,d))continue;
   const recurring=fixed.has(d)&&!r.once;
   const time=(x    )=>at(recurring?{...x,special:{}}:x,d);
   if(time(r)!==time(old))add(r,'time',d,[d,time(old)],[d,time(r)],recurring)
  }
  if(old.duration!==r.duration){
   const d=nextWeekday(r.start>kstDay()?r.start:kstDay(),r.w);
   if(onDay(r,d))add(r,'length',d,[d,old.duration],[d,r.duration],!r.once)
  }
 }
 if(input.action==='save'&&!input.delta.initial){
  // The validated "before" entries match the database. New teacher enrollments
  // can be assigned different permanent IDs, so resolve those from the book.
  if(input.delta.enroll){
   const existed=new Set(prior.db.map(r=>r.id));
   for(const r of b.db)if(!existed.has(r.id))compareSchedule(r)
  }else for(const {id,before,after} of input.delta.rows){
   const r=current.get(id);
   if(!r||!after)continue;
   const old=before?.row;
   compareSchedule(r,old);
   if(!old)continue;
   compareAttendance(r,old,before.bookings,after.bookings);
   if(!eq(old.alerts,r.alerts)){
    const existing=new Set(lessonRules(old).filter(a=>a.kind==='video').map(a=>a.id));
    for(const a of lessonRules(r))if(a.kind==='video'&&!existing.has(a.id)&&a.start!=null){
     const d=a.date||a.from;
     if(d&&videoOn(r,a,d))add(r,'video',d,undefined,[d,a.start],!a.date&&!r.once)
    }
   }
  }
 }else if(input.action==='classrooms'&&input.change.mode==='publish'&&input.change.plan.moves.length>0||input.action==='student'&&input.change.kind==='endWeekday'||input.action==='memoSchedule'&&input.change.kind==='week'){
  const old=new Map(prior.db.map(r=>[r.id,r]));
  for(const r of b.db)if(allowed(p,r.sub))compareSchedule(r,old.get(r.id))
 }else if(input.action==='assignVideo'||input.action==='editVideo'||input.action==='memoSchedule'&&input.change.kind==='video'){
  // The backing weekday can be different from the day on the video timetable.
  const target=current.get(input.id) ;
  const old=new Map(prior.db.map(r=>[r.id,r]));
  for(const r of registration(b,target)){
   const was=old.get(r.id);
   if(!was||eq(was.alerts,r.alerts))continue;
   const rules=lessonRules(was),nextRules=lessonRules(r);
   const from=input.action==='memoSchedule'?input.change.from:input.day;
   const removed=rules.find(a=>videoOn(was,a,from)&&!nextRules.some(q=>q.id===a.id&&videoOn(r,q,from)));
   const inserted=nextRules.find(a=>a.kind==='video'&&!rules.some(x=>x.id===a.id));
   const to=inserted?.date||inserted?.from||from;
   const repeat=input.action==='memoSchedule'?input.change.kind==='video'&&input.change.repeat:input.repeat;
   if(removed||inserted)add(r,'video',from,removed?[from,removed.start ]:undefined,inserted?[to,inserted.start ]:undefined,repeat)
  }
 }
 // Drop orphaned notices before an ID can be reused. The book's actual data
 // always has priority over this bounded, recent display history.
 const kept               =[];
 let budget=80000;
 const old=input.action==='save'&&input.delta.initial?[]:prior.lessonUpdates||[];
 for(const e of [...fresh,...old]){
  const r=current.get(e.id);
  if(!r&&!partial||r?.withdrawn&&(e.kind!=='absence'||!r.marks[e.date]))continue;
  const correction=input.action==='student'&&input.change.kind==='correctSubject'||input.action==='camp'&&input.change.kind==='correct';
  if(r&&r.sub!==e.sub&&!correction)continue;
  const note=!r||r.sub===e.sub?e:{...e,sub:r.sub};
  budget-=updateBytes(JSON.stringify(note))+1;
  if(budget<0||kept.length>=500)break;
  kept.push(note)
 }
 if(kept.length)b.lessonUpdates=kept
}

function guardRetention(input          ,from       ){
 function expired()      {return reject(422,'보관 기간이 지난 수업이에요. '+from+'부터 기록할 수 있어요.')}
 if(input.action==='camp'&&('from' in input.change&&input.change.from<from||input.change.kind==='create'&&input.change.info.from<from))expired();
 if(input.action==='student'&&input.change.kind==='endWeekday'&&input.change.from<from)expired();
 if(input.action!=='save')return;
 if(input.delta.closures?.after.some(c=>c.end<from)||input.delta.holidayOpenDays?.after.some(d=>d<from))expired();
 for(const {before,after} of input.delta.rows){
  if(!after)continue;
  const r=after.row;
  if(r.start<from&&r.start!==before?.row.start||r.end&&r.end<=from&&r.end!==before?.row.end)expired();
  for(const field of ['marks','notes','memoLog','videoMarks','special','times','handled']         ){
   for(const d of Object.keys(r[field]||{})){
    if(d.slice(0,10)>=from)continue;
    if(field==='marks'&&before?.row.marks[d]&&before.bookings.some(k=>k.from===d&&k.date>=from))continue;
    if(!eq(r[field]?.[d],before?.row[field]?.[d]))expired()
   }
  }
  if(after.bookings.some(k=>k.date<from||k.from<from&&!before?.bookings.some(o=>k.from===o.from)))expired();
  if(r.alerts?.some(a=>a.date&&a.date<from||a.until&&a.until<=from))expired()
 }
}

// Plain attendance changes can use just one student partition. Edits that
// affect capacity, scheduling, separate video attendance or bookings go
// through the complete validator. The client never chooses the SQL scope.
function singleEdit(input          ,head       ,p       )               {
 if(input.action!=='save'||input.clientRev!==head.rev)return;
 const patch=input.delta;
 if(patch.rooms.length||patch.initial||patch.enroll||patch.roomChoices!==undefined||patch.closures||patch.holidayOpenDays||patch.rows.length!==1)return;
 const {id,before,after}=patch.rows[0];
 if(!before||!after||id!==before.row.id||id!==after.row.id||!eq(before.bookings,after.bookings)||before.bookings.some(k=>k.from<head.retained_from))return;
 const {marks:a,notes:n1,memoLog:l1,handled:h1,...restA}=before.row;
 const {marks:b,notes:n2,memoLog:l2,handled:h2,...restB}=after.row;
 if(!eq(restA,restB)||!allowed(p,restA.sub)||restA.withdrawn)return;
 // Reopening a seat requires the whole room's bookings, including other lanes.
 if(Object.keys(a).some(d=>['x','o','n'].includes(a[d])&&!['x','o','n'].includes(b[d])))return;
 const camps=(JSON.parse(head.book)        ).camps||[];
 if(camps.length&&[...Object.keys(a),...Object.keys(b)].some(d=>a[d]!==b[d]&&camps.some(c=>d>=c.from&&d<=c.to)))return;
 return {id,lane:laneFor(before.row),sub:restA.sub}
}
function editReply(p       ,s       ,b     ,e     ,size        ){
 p=scopePerson(p,b);
 const row=b.db.find(r=>r.id===e.id&&r.sub===e.sub);
 if(!allowed(p,e.sub)||!row)deny();
 return {edit:row,stamp:p.stamp,rev:s.rev,updated:s.updated,retainedFrom:s.retained_from,
   used:owns(p)?usage(size||s.packed_bytes):undefined,lessonUpdates:(b.lessonUpdates||[]).filter(x=>allowed(p,x.sub))}
}
async function run(db           ,actor       ,body        ,useCalendar=false){
 const input=requestBody.parse(body);
 let p=actor;
 if(input.action!=='read'&&input.stamp!==p.stamp)deny();
 if(input.action==='initialize'||input.action==='features'||input.action==='classrooms'||input.action==='catalog'||input.action==='read'||input.action==='save'||input.action==='camp'||input.action==='student'||input.action==='memoSchedule'||input.action==='assignVideo'||input.action==='editVideo'){
  for(let retry=0;retry<3;retry++){
   const cached=input.action==='read'&&input.stamp===p.stamp?input.rev??-1:-1;
   const from=retentionStart();
   const school=await db.prepare('SELECT s.id,s.label,s.updated,s.rev,s.retained_from,s.packed_bytes,s.last_edit,CASE WHEN s.rev=? AND s.retained_from>=? THEN NULL ELSE s.book END AS book FROM schools s JOIN members m ON s.id=m.school WHERE s.active=1 AND s.id=? AND m.uid=? AND m.stamp=?').bind(cached,from,p.school,p.uid,p.stamp).first        ();
   if(!school)deny();
   // Also enforce expiry on authenticated access, including a cached poll
   // across midnight. Reload after maintenance to avoid overwriting a save.
   if(school.retained_from<from){await retainSchool(db,school,from);continue}
   if(input.action==='read'&&school.rev===cached)return view(p,school,true);
   if(input.action!=='read'&&input.action!=='save'&&school.rev!==input.rev)conflict();
   let scoped               ;
   if(input.action==='read'){
    if(input.partial&&cached>=0&&cached===school.rev-1&&school.last_edit){
     const e=JSON.parse(school.last_edit)        ;
     if(allowed(actor,e.sub))scoped=e
    }
   }else if(input.action!=='initialize'&&input.action!=='features')scoped=singleEdit(input,school,actor);
   const snapshot=await loadParts(db,school,scoped?.lane,actor);
   if(!snapshot)continue;
   const data=snapshot.data;
   if(input.action==='read')return scoped?editReply(actor,school,data,scoped,snapshot.size):view(actor,school,false,data,snapshot.size);
   if(input.action==='initialize'||input.action==='features'){
    if(!owns(actor))deny();
    if(input.action==='initialize'){
     if(!data.needsSetup||!freshArchiveTarget(school,data)||await db.prepare('SELECT school FROM onda_book_written WHERE school=?').bind(p.school).first())
       reject(409,'이미 설정된 출석부입니다. 새로고침해 주세요.');
     initializeCourses(data,input.courses,from)
    }else if(data.needsSetup)reject(409,'처음 설정을 먼저 마쳐 주세요.');
    data.features=input.features;
    checkFeatures(data);
    const updated=Date.now(), saved=await persist(db,school,snapshot,data,{now:updated,actor});
    if(!saved)conflict();
    return view(actor,{...school,rev:school.rev+1,updated,packed_bytes:saved.weight},false,data,saved.size)
   }
   if(data.needsSetup)reject(409,'먼저 과목과 교실을 설정하세요.');
   if(input.action==='camp'&&data.features?.camp===false)reject(409,'학원 관리에서 특강 시간표를 먼저 켜세요.');
   if((input.action==='assignVideo'||input.action==='editVideo')&&data.features?.video===false)reject(409,'학원 관리에서 개별 일정을 먼저 켜세요.');
   p=scopePerson(actor,data);
   guardRetention(input,from);
   if(useCalendar&&kstDay()>='2027-01-01')cachedDays.set(data.settings,await cachedHolidayDays(db));
   if(input.action==='catalog')await manageCatalog(db,data,p,input.change);
   // Ordinary patches supply verified before-images. Only commands which
   // mutate timetable rows in place need a separate copy of the prior rows.
   const prior={...data};
   delete data.lessonUpdates;
   const releasing=input.action==='camp'&&['delete','end','leave'].includes(input.change.kind);
   if(input.action==='classrooms'&&input.change.mode==='publish'&&input.change.plan.moves.length>0||releasing||input.action==='assignVideo'||input.action==='editVideo'||input.action==='memoSchedule'&&input.confirm||input.action==='student'&&input.change.kind==='endWeekday')prior.db=structuredClone(data.db);
   if(input.action==='classrooms')applyClassrooms(data,p,input.change);
   const campPlan=input.action==='camp'?changeCamp(data,p,input.change):null;
   const plan=input.action==='memoSchedule'?changeMemoSchedule(data,p,input.id,input.change,kstDay()):null;
   if(input.action==='memoSchedule'&&!input.confirm)return {plan,rev:school.rev};
   if(input.action==='assignVideo')assignVideo(data,p,input.id,input.day,input.time,input.repeat);
   if(input.action==='editVideo')editVideo(data,p,input.id,input.ruleId,input.day,input.repeat,input.change);
   if(input.action==='student')manageStudent(data,p,input.id,input.change);
   if(input.action==='save')apply(data,p,input.delta);
   checkFeatures(data);
   if(input.action!=='catalog'&&(data.camps?.length||releasing))
    validateCamps(data,p,input.action==='save'?affectedAttendanceDays(input.delta):undefined,releasing?campRestorations(prior,data):undefined);
   if(input.action==='camp'&&!input.confirm){
    return {plan:campPlan,rev:school.rev}
   }
   const updated=Date.now();
   withLessonUpdates(data,prior,input,p,updated,!!scoped);
   if(input.action==='save'&&input.delta.rows.some(e=>e.before?.bookings.some(k=>k.from<from))
      ||input.action==='student'&&input.change.kind==='finish'&&input.change.from<from)
    trimBook(data,from);
   const saved=await persist(db,school,snapshot,data,{now:updated,actor,edit:scoped});
   if(saved){
    const latest={...school,updated,rev:school.rev+1,packed_bytes:saved.weight};
    return scoped?editReply(actor,latest,data,scoped,saved.size):
     {...view(p,latest,false,data,saved.size),...(campPlan?{campPlan}:{})}
   }
  }
  conflict()
 }
 if(!owns(p))deny();
 if(input.action==='assign')await requireActiveMask(db,p.school,input.mask);
 if(input.action==='assign'||input.action==='remove'){
  const where=" WHERE id=? AND school=? AND role='teacher' AND stamp=?";
  const action=input.action==='remove'?db.prepare('DELETE FROM members'+where).bind(input.target,p.school,input.prior):
   db.prepare('UPDATE members SET mask=?,stamp=?'+where).bind(input.mask,uuid(),input.target,p.school,input.prior);
  if(!(await action.run()).meta.changes)conflict()
 }
 return team(db,p)
}
function reply(body        ,status=200){
 return Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Vary':'Cookie'}})
}
const schoolCode=(school       )=>school.slice(0,8).toUpperCase();
async function digest(value       ){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}
async function passwordHash(pass       ,salt=uuid()){
 const enc=new TextEncoder();
 let bytes             =enc.encode(pass.normalize('NFC'));
 for(let i=0;i<6;i++){
  const key=await crypto.subtle.importKey('raw',bytes,'PBKDF2',false,['deriveBits']);
  bytes=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt+':'+i),iterations:100000},key,256);
 }
 return 'v1$'+salt+'$'+btoa(String.fromCharCode(...new Uint8Array(bytes               )))
}
async function matches(handle       ,pass       ,stored       ){
 if(pass.length>128)return false;
 if(!stored.startsWith('v1$'))return false;
 const hash=await passwordHash(pass,stored.split('$')[1]);
 let diff=hash.length^stored.length;
 for(let i=0;i<hash.length;i++)diff|=hash.charCodeAt(i)^stored.charCodeAt(i);
 return diff===0
}
const loginName=z.string().trim().toLowerCase().regex(/^[가-힣a-z0-9_-]{3,24}$/);
const cookieName='__Host-onda';
async function enter(db           ,member       ,keep        ,proof        ){
 const value=uuid()+uuid(),seconds=keep?604800:43200;
 const insert=db.prepare("INSERT INTO sessions(digest,member,expires) SELECT ?,id,? FROM members WHERE id=? AND (? IS NULL OR EXISTS(SELECT 1 FROM logins WHERE member=? AND digest=?))").bind(await digest(value),Date.now()+seconds*1000,member,proof||null,member,proof||null);
 const ops=[db.prepare("DELETE FROM sessions WHERE expires<?").bind(Date.now()),insert];
 if(proof)ops.push(db.prepare("UPDATE logins SET seen=1,attempts=0,attempt_until=0 WHERE member=?").bind(member));
 const out=await db.batch(ops);
 if(!out[1].meta.changes)deny();
 const r=reply({ok:true});r.headers.set("Set-Cookie",cookieName+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict'+(keep?'; Max-Age='+seconds:''));
 return r
}
// The owner's portable file carries only classroom records, never jobs,
// account credentials, sessions, recovery information or parent link tokens.
const slot=z.tuple([date,integer(0,1440)]);
const backupSchema=z.object({
 format:z.literal('onda-classroom-1'),
 created:integer(0,Number.MAX_SAFE_INTEGER),label:line,
 data:z.object({
  features:featuresSchema.optional(),
  separateStudents:z.array(z.tuple([ident,ident]).refine(([x,y])=>x<y)).refine(p=>new Set(p.map(v=>v.join('/'))).size===p.length).optional(),
  originals:originalsSchema.optional(),pastCourses:pastSchema.optional(),roomPlans:classroomHistory.optional(),db:z.array(row).max(10000),bookings:z.array(booking),settings:z.array(room).min(1).max(31),
  closures:closures.optional(),holidayOpenDays:holidayOpenDays.optional(),removedSubjects:z.array(subject).optional(),
  camps:z.array(campInfo.extend({id:ident,ended:date.optional(),changes:z.array(z.object({
   ts:integer(0,Number.MAX_SAFE_INTEGER),by:z.string().max(120),message:z.string().max(2000),directorOnly:z.literal(true).optional()
  }).strict())}).strict()).optional(),
  lessonUpdates:z.array(z.object({id,sub:subject,date,ts:integer(0,Number.MAX_SAFE_INTEGER),by:z.enum(['teacher','director']),
   kind:z.enum(['absence','videoAbsence','time','length','start','end','video']),
   previous:slot.optional(),next:slot.optional(),repeat:z.boolean().optional()}).strict()).optional(),
  enrollmentEvents:z.array(z.object({day:date,name:line,tag:z.string().max(16).optional(),sub:subject,kind:z.enum(['new','add','drop','exit','review']),
   studentKey:ident.optional(),firstOn:date.optional()}).strict()).optional()
 }).strict()
}).strict();
function validatedArchiveData(data     ){
 const ids=new Map(data.db.map(r=>[r.id,r]));
 const camps=new Map((data.camps||[]).map(c=>[c.id,c]));
 const removed=new Set(data.removedSubjects||[]);
 const keys=new Set        ();
 const validSub=(sub       )=>!!data.settings[sub];
 if(data.originals?.some(x=>!data.settings[x.sub])||data.pastCourses?.some(x=>!data.settings[x.sub])||data.roomPlans?.some(x=>!data.settings[x.sub])||ids.size!==data.db.length||camps.size!==(data.camps||[]).length||
  removed.size!==(data.removedSubjects||[]).length||[...removed].some(s=>!validSub(s))||!activeMask(data)||
  data.settings.some(s=>s.close<=s.open)||
  (data.camps||[]).some(c=>!validSub(c.sub)||removed.has(c.sub))||
  (data.closures||[]).some(c=>c.sub!==undefined&&!validSub(c.sub))||
  (data.enrollmentEvents||[]).some(e=>!validSub(e.sub))||
  (data.lessonUpdates||[]).some(e=>!validSub(e.sub))||
  data.db.some(r=>!validSub(r.sub)||removed.has(r.sub)||at(r,r.start)<0||(!r.camp&&r.duration>720)||
   !!r.camp&&(!camps.has(r.camp.key)||camps.get(r.camp.key) .sub!==r.sub||!camps.get(r.camp.key) .slots[r.camp.slot])))reject(422,'백업 파일의 수업이나 과목 연결을 확인해 주세요.');
 for(const k of data.bookings){
  const target=ids.get(k.id),key=k.id+'/'+k.from;
  if(!target||target.sub!==k.sub||target.name!==k.name||!['x','o'].includes(target.marks[k.from])||keys.has(key))
   reject(422,'백업 파일의 보강 연결이 맞지 않아요. 복원하지 않았어요.');
  keys.add(key)
 }
 return data
}
// The bootstrap flag belongs only to a brand-new deployment. Never infer it from an empty roster.
function initializeCourses(book     ,inputs                              ,from       ){
 const normalize=(s       )=>s.normalize('NFKC').trim().replace(/\s+/g,' ');
 const key=(s       )=>s.replace(/\s/g,'').toLowerCase();
 const used=new Set(['전체','전체과목','영어랩실']);
 const plans                =[];
 book.settings=inputs.map((input,sub)=>{
  const name=normalize(input.name);
  if(!/^[가-힣A-Za-z0-9][가-힣A-Za-z0-9 ·+()._/-]{0,19}$/.test(name)||used.has(key(name)))
   reject(422,'과목 이름을 확인하세요. 중복되거나 예약된 이름은 사용할 수 없어요.');
  used.add(key(name));
  const names=input.rooms.map(normalize);
  if(names.some(n=>!n||n.length>30||/[<>\u0000-\u001f]/.test(n))||new Set(names.map(key)).size!==names.length)
   reject(422,name+'의 교실 이름을 확인하세요. 같은 과목에 같은 이름의 교실을 두 번 쓸 수 없어요.');
  const columns=names.map((name,i)=>({name,key:uuid(),limit:0,tone:i%8}));
  plans.push({sub,from,once:false,draft:false,version:uuid(),moves:[],days:Array.from({length:7},(_,w)=>({w,rooms:columns.map(c=>({...c})),seats:[]}))});
  return {name,limit:0,duration:input.minutes,open:780,close:1140}
 });
 book.roomPlans=classroomHistory.parse(plans);
 delete book.needsSetup
}
function checkFeatures(data     ){
 if(data.features?.video===false&&data.db.some(r=>r.alerts?.some(a=>a.kind==='video')||Object.keys(r.videoMarks||{}).length))
  reject(409,'개별 일정 기록이 연결돼 있어요. 개별 일정을 켜 두세요.');
 if(data.features?.camp===false&&(data.camps?.length||data.db.some(r=>r.camp)))
  reject(409,'특강 기록이 연결돼 있어요. 특강 시간표를 켜 두세요.')
}
function freshArchiveTarget(school       ,data     ){
 // Even a school emptied by ordinary deletion does not become a fresh target.
 return !data.db.length&&!data.bookings.length&&!data.camps?.length&&
  !data.lessonUpdates?.length&&!data.enrollmentEvents?.length&&!data.closures?.length&&
  !data.pastCourses?.length&&!data.originals?.length&&!data.roomPlans?.length&&!data.holidayOpenDays?.length&&!data.removedSubjects?.length&&(data.needsSetup?data.settings.length===0:eq(data.settings,empty().settings))
}
async function archiveAction(db           ,p       ,body                       ){
 if(!owns(p)||body.stamp!==p.stamp)deny();
 const header=await db.prepare("SELECT * FROM schools WHERE id=? AND active=1").bind(p.school).first        ();
 if(!header)deny();
 const snapshot=await loadParts(db,header,undefined,p);
 if(!snapshot)conflict();
 if(body.action==='backup'){
  if(snapshot.data.needsSetup)reject(409,'먼저 학원 설정을 끝내 주세요.');
  const data=trimBook(snapshot.data,retentionStart());
  const payload={format:'onda-classroom-1',created:Date.now(),label:header.label,data};
  const checked=backupSchema.safeParse(payload);
  if(!checked.success)reject(422,'복원 가능한 백업 형식을 확인하지 못했어요. 원본 기록은 그대로예요.');
  validatedArchiveData(checked.data.data);
  return reply(payload)
 }
 if(header.rev!==body.rev||!freshArchiveTarget(header,snapshot.data)||await db.prepare('SELECT school FROM onda_book_written WHERE school=?').bind(p.school).first())reject(409,'등록·수정 이력이 없는 새 빈 출석부에서만 복원할 수 있어요.');
 if(await db.prepare("SELECT id FROM members WHERE school=? AND role='teacher' LIMIT 1").bind(p.school).first())reject(409,'선생님을 등록하기 전의 새 출석부에서만 복원할 수 있어요.');
 const parsed=backupSchema.safeParse(body.archive);
 if(!parsed.success)reject(422,'독립판에서 저장한 백업 파일인지 확인해 주세요.');
 if(await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='parent_calendar_shares'").bind().first()&&await db.prepare("SELECT id FROM parent_calendar_shares WHERE school=? LIMIT 1").bind(p.school).first())reject(409,'학부모 공유 기록이 있는 출석부에는 복원할 수 없어요.');
 const data=validatedArchiveData(parsed.data.data);
 checkFeatures(data);
 const cutoff=retentionStart();
 trimBook(data,cutoff);
 validatedArchiveData(data);
 if(body.confirm!==true)return reply({label:parsed.data.label,created:parsed.data.created,rows:data.db.length,rev:header.rev});
 const saved=await persist(db,header,snapshot,data,{actor:p,now:Date.now(),cutoff});
 if(!saved)conflict();
 return reply({ok:true,rows:data.db.length})
}
async function recoverOwner(db           ,body                       ){
 const key=String(body.recovery||'').replace(/[-\s]/g,'').toUpperCase();
 if(!/^[0-9A-F]{40}$/.test(key)||typeof body.password!=='string'||Array.from(body.password.normalize('NFC').trim()).length<6||body.password.length>128)reject(422,'복구 코드와 새 비밀번호를 확인해 주세요.');
 const time=Date.now();
 const attempt=await db.prepare('UPDATE onda_install SET tries=CASE WHEN until_ms<=? THEN 1 ELSE tries+1 END,until_ms=CASE WHEN until_ms<=? THEN ? ELSE until_ms END WHERE until_ms<=? OR tries<8').bind(time,time,time+900000,time).run();
 if(!attempt.meta.changes)reject(429,'15분 뒤에 다시 시도해 주세요.');
 const owner=await db.prepare("SELECT o.owner,l.handle FROM onda_install o JOIN logins l ON l.member=o.owner JOIN members m ON m.id=o.owner WHERE o.recovery=? AND m.role='director'").bind(await digest(key)).first                              ();
 if(!owner)reject(403,'설치할 때 보관한 원장님 복구 코드를 확인해 주세요.');
 const result=await db.batch([
  db.prepare('UPDATE logins SET digest=?,attempts=0,attempt_until=0 WHERE member=?').bind(await passwordHash(body.password),owner.owner),
  db.prepare('DELETE FROM sessions WHERE member=?').bind(owner.owner),
  db.prepare('UPDATE members SET stamp=? WHERE id=?').bind(uuid(),owner.owner),
  db.prepare('UPDATE onda_install SET tries=0,until_ms=0 WHERE owner=?').bind(owner.owner)
 ]);
 if(!result[0].meta.changes)deny();
 return reply({code:owner.handle.split('/')[0],login:owner.handle.split('/')[1]})
}

async function handleBook(req        ,db                     ,holidayServiceKey        ){
 try{
 if(!db)return reply({error:'저장소 연결을 확인해 주세요.'},503);
 if(req.method!=='POST'||req.headers.get('x-rollbook')!=='1'||!req.headers.get('content-type')?.startsWith('application/json')||req.headers.get('sec-fetch-site')==='cross-site')deny();
 const archive=req.headers.get('x-onda-restore')==='1';
 const maxBytes=archive?12_000_000:4_000_000;
 if(Number(req.headers.get('content-length'))>maxBytes)reject(413,'한 번에 처리할 수 있는 크기를 넘었어요.');
 const text=await req.text();
 if(text.length>maxBytes)invalid();
 const body=JSON.parse(text)                          ;
 if(archive&&body.action!=='restore')invalid();
 if(body.action==='recoverOwner')return await recoverOwner(db,body);
 const token=await digest((req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1)||'');
 if(body.action==='logout'){
  await db.prepare('DELETE FROM sessions WHERE digest=?').bind(token).run();
  const r=reply({ok:true});r.headers.set('Set-Cookie',cookieName+'=; Max-Age=0; Path=/; Secure; HttpOnly; SameSite=Strict');return r
 }
 if(body.action==='login'){
  if(typeof body.password!=='string'||!body.password||(body.code!==undefined&&typeof body.code!=='string')||typeof body.login!=='string')deny();
  // Each installation owns exactly one school. Derive the prefix here, even on a new device.
  // Legacy clients may still send a code. Never use it to select another school.
  const requestedCode=body.code===undefined?null:String(body.code).trim().toUpperCase();
  const login=String(body.login).normalize('NFC').trim().toLowerCase();
  if(!/^[가-힣a-z0-9_-]{3,24}$/.test(login))return reply({error:'아이디와 비밀번호를 확인해 주세요.'},401);
  const found=await db.prepare("SELECT l.member,l.digest,l.handle FROM logins l JOIN members m ON m.id=l.member JOIN schools s ON s.id=m.school WHERE s.active=1 AND (SELECT count(*) FROM schools)=1 AND l.handle=upper(s.id)||'/'||? AND (? IS NULL OR upper(s.id)=?)").bind(login,requestedCode,requestedCode).first                                             ();
  if(found){
   const now=Date.now();
   const attempt=await db.prepare('UPDATE logins SET attempts=CASE WHEN attempt_until<=? THEN 1 ELSE attempts+1 END,attempt_until=CASE WHEN attempt_until<=? THEN ? ELSE attempt_until END WHERE member=? AND (attempt_until<=? OR attempts<8)').bind(now,now,now+900000,found.member,now).run();
   if(!attempt.meta.changes)return reply({error:'로그인 시도가 많아요. 잠시 후 다시 시도해 주세요.'},429);
  }
  if(!found||!await matches(found.handle,String(body.password),found.digest))return reply({error:'아이디와 비밀번호를 확인해 주세요.'},401);
  return enter(db,found.member,body.keep===true,found.digest)
 }
 const p=await db.prepare("SELECT m.*,l.handle FROM sessions x JOIN members m ON x.member=m.id JOIN schools s ON s.id=m.school LEFT JOIN logins l ON l.member=m.id WHERE x.digest=? AND x.expires>? AND s.active=1").bind(token,Date.now()).first                        ();
 if(!p)return reply({error:'로그인이 필요해요.'},401);
 if(['messageCount','messageList','messageSend','messageConfirm'].includes(String(body.action))){
  const status=await db.prepare("SELECT json_extract(book,'$.features.mail') AS enabled,json_extract(book,'$.needsSetup') AS pending FROM schools WHERE id=?").bind(p.school).first                                           ();
  if(!status||status.enabled===0||status.pending)reject(409,'학원 관리에서 선생님 메시지를 먼저 켜세요.');
  return reply(await messageRequest(db,p,body,reject))
 }
 if(body.action==='reviewList'||body.action==='reviewSave'){
  return reply(await reviewRequest(db,p,body,kstDay(),retentionStart(),async rev=>{
   const head=await db.prepare('SELECT id,rev,book,retained_from,packed_bytes,last_edit FROM schools WHERE id=? AND rev=? AND active=1').bind(p.school,rev).first        ();
   if(!head)return;
   const snap=await loadParts(db,head,undefined,p);
   if(!snap)return;
   const book=snap.data;
   if(holidayServiceKey?.trim()&&kstDay()>='2027-01-01')cachedDays.set(book.settings,await cachedHolidayDays(db));
   return {book,actor:scopePerson(p,book)}
  },{isClosed,at,sameLearner},reject))
 }
 if(body.action==='backup'||body.action==='restore')return await archiveAction(db,p,body);
 if(body.action==='parentShareIssue'||body.action==='parentShareList'||body.action==='parentShareRevoke'){
  if(body.stamp!==p.stamp||!owns(p))deny();
  if(body.action==='parentShareList'&&body.check!==true)return reply({links:await listParentShares(db,p.school)});
  if(body.action==='parentShareRevoke'){
   await revokeParentShare(db,p.school,ident.parse(body.id));return reply({ok:true})
  }
  const checking=body.action==='parentShareList',from=retentionStart();
  const issued=checking?await inspectParentShares(db,p.school):[];
  if(checking&&!issued.length)return reply({links:[]});
  const book=await fullBook(db,p.school,p);
  if(!book)conflict();
  const owner=scopePerson(p,book);
  const holidaysByYear=new Map                                         ();
  const pauses=book.db.filter(x=>x.camp?.mode==='skip');
  const buildCalendar=async(year       ,roster      )=>{
   if(!holidaysByYear.has(year))holidaysByYear.set(year,shareHolidays(db ,year,holidayServiceKey));
   const {holidays,pending}=await holidaysByYear.get(year) ;
   const schedule=roster.map(r=>({...r,skipped:r.once?undefined:new Set(pauses
    .filter(x=>x.sub===r.sub&&sameLearner(x,r)).flatMap(x=>x.camp .dates))}));
   const snapshot=annualSnapshot(year,schedule,book.bookings,book.closures||[],holidays,book.holidayOpenDays||[],pending);
   return trimCalendar(snapshot,from)
  }
  if(checking){
   // Only compare visible dates and flags. Never return the stored snapshot,
   // a student key or a token, and never replace an issued link here.
   const links=[];
   for(const share of issued){
    const {id:linkId,year,label,expires,subject_key:key}=share;
    const legacy=key.startsWith('legacy:');
    const target=book.db.find(r=>!r.camp&&!r.withdrawn&&allowed(owner,r.sub)&&
     (legacy?!r.studentKey&&'legacy:'+r.id===key:r.studentKey===key));
    let status='missing';
    if(target){
     const roster=related(book,target).filter(x=>!x.withdrawn&&allowed(owner,x.sub));
     if(!legacy||!ambiguous(roster)){
      try{
       const latest=await buildCalendar(year,roster);
       const sent=trimCalendar(JSON.parse(share.snapshot),from);
       status=latest.holidayPending&&!sent.holidayPending?'unavailable':
        JSON.stringify(latest.days)===JSON.stringify(sent.days)&&latest.holidayPending===!!sent.holidayPending?'same':'changed'
      }catch{status='unavailable'}
     }
    }
    links.push({id:linkId,year,label,expires,status,rowId:target?.id})
   }
   return reply({links})
  }
  const rowId=id.parse(body.id),year=integer(1900,2200).parse(body.year);
  if(year<+from.slice(0,4))reject(422,'출석부 보관 기간이 지난 연도예요.');
  const target=book.db.find(x=>x.id===rowId&&!x.camp&&!x.withdrawn&&allowed(owner,x.sub));
  if(!target)conflict();
  const roster=related(book,target).filter(x=>!x.withdrawn&&allowed(owner,x.sub));
  if(!target.studentKey&&ambiguous(roster))reject(422,'같은 이름의 등록을 먼저 확인해 주세요.');
  const snapshot=await buildCalendar(year,roster);
  const key=target.studentKey||('legacy:'+roster.reduce((min,x)=>Math.min(min,x.id),rowId));
  return reply(await issueParentShare(db,p.school,key,target.name+(target.tag?' · '+target.tag:''),snapshot))
 }
 if(body.action==='officialHolidays'){
  if(body.stamp!==p.stamp)deny();
  return reply(await officialHolidayYear(db,integer(2028,2200).parse(body.year),holidayServiceKey))
 }
 if(['issue','reset','self'].includes(String(body.action))){
  if(body.stamp!==p.stamp||(body.action!=='self'&&!owns(p))||(body.action==='self'&&!owns(p)&&!p.handle))deny();
  let member=p.id,school=p.school,login='',existing=false;
  const ops                      =[];
  if(body.action==='issue'){
   if(body.director)deny();
   const label=line.parse(body.label);
   login=loginName.parse(body.login);
   member=uuid();
   ops.push(db.prepare(addMember).bind(member,'local:'+member,'local:'+member,school,'teacher',await requireActiveMask(db,school,subjectMask.parse(body.mask)),label,uuid(),Date.now()))
  }else if(body.action==='reset'){
   const target=await db.prepare("SELECT m.*,l.handle FROM members m JOIN logins l ON l.member=m.id WHERE m.id=?").bind(ident.parse(body.target)).first                        ();
   if(!target||target.role!=='teacher'||target.school!==p.school)deny();
   member=target.id;school=target.school;login=target.handle.split('/')[1];existing=true
  }else{
   login=p.handle?p.handle.split('/')[1]:loginName.parse(body.login);existing=!!p.handle
  }
  const handle=schoolCode(school)+'/'+login;
  if(!existing&&await db.prepare("SELECT member FROM logins WHERE handle=?").bind(handle).first())reject(409,'이미 사용 중인 아이디예요.');
  if(typeof body.password!=='string'||Array.from(body.password.normalize('NFC').trim()).length<6||body.password.length>128)reject(422,'비밀번호를 6~128자로 입력해 주세요.');
  if(body.action==='self'&&existing){
   const prior=await db.prepare('SELECT digest FROM logins WHERE member=?').bind(member).first                 ();
   if(!prior||!await matches(handle,String(body.current||''),prior.digest))reject(422,'현재 비밀번호를 확인해 주세요.')
  }
  const hash=await passwordHash(body.password)
  if(existing){
   ops.push(db.prepare('UPDATE logins SET digest=?,seen=0,attempts=0,attempt_until=0 WHERE member=?').bind(hash,member));
   ops.push(db.prepare('DELETE FROM sessions WHERE member=? AND digest<>?').bind(member,token))
  }else ops.push(db.prepare('INSERT INTO logins(member,handle,digest) VALUES(?,?,?)').bind(member,handle,hash));
  await db.batch(ops);
  return reply({code:schoolCode(school),login})
 }
 if(body.action==='teacher'||body.action==='school')deny();
 const result=await run(db,p,body,!!holidayServiceKey?.trim());
 return reply({...result,code:schoolCode(p.school),login:p.handle?.split('/')[1]||''})
 }catch(e){
 if(e instanceof SectionTooLarge)return reply({error:'저장 단위가 너무 커서 이번 변경을 반영할 수 없어요. 기록을 백업하고 관리자에게 문의하세요.'},413);
 if(e instanceof Notice)return reply({error:e.message},e.status);
 if(e instanceof z.ZodError||e instanceof SyntaxError)return reply({error:'이름과 아이디를 확인해 주세요.'},422);
 return reply({error:'저장소 연결을 확인해 주세요.'},503)
 }
}

return {passwordHash,handleBook};
})();
// lib/academy.ts
const part10=(()=>{
const ONDA_SCHEMA="CREATE TABLE `members` (\n\t`id` text PRIMARY KEY NOT NULL,\n\t`email` text NOT NULL,\n\t`uid` text,\n\t`school` text NOT NULL,\n\t`role` text NOT NULL,\n\t`mask` integer NOT NULL,\n\t`label` text NOT NULL,\n\t`stamp` text NOT NULL,\n\t`created` integer NOT NULL,\n\tFOREIGN KEY (`school`) REFERENCES `schools`(`id`) ON UPDATE no action ON DELETE no action\n);\n\nCREATE UNIQUE INDEX `members_email_unique` ON `members` (`email`);\nCREATE UNIQUE INDEX `members_uid_unique` ON `members` (`uid`);\nCREATE INDEX `members_school_idx` ON `members` (`school`);\nCREATE TABLE `schools` (\n\t`id` text PRIMARY KEY NOT NULL,\n\t`label` text NOT NULL,\n\t`active` integer DEFAULT 1 NOT NULL,\n\t`rev` integer DEFAULT 0 NOT NULL,\n\t`book` text NOT NULL,\n\t`updated` integer NOT NULL\n);\n\nCREATE TABLE `logins` (\n\t`member` text PRIMARY KEY NOT NULL,\n\t`handle` text NOT NULL,\n\t`digest` text NOT NULL,\n\t`seen` integer DEFAULT 0 NOT NULL,\n\tFOREIGN KEY (`member`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade\n);\n\nCREATE UNIQUE INDEX `logins_handle_unique` ON `logins` (`handle`);\nCREATE TABLE `sessions` (\n\t`digest` text PRIMARY KEY NOT NULL,\n\t`member` text NOT NULL,\n\t`expires` integer NOT NULL,\n\tFOREIGN KEY (`member`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade\n);\n\nALTER TABLE `logins` ADD `attempts` integer DEFAULT 0 NOT NULL;\nALTER TABLE `logins` ADD `attempt_until` integer DEFAULT 0 NOT NULL;\nALTER TABLE `schools` ADD `retained_from` text DEFAULT '' NOT NULL;\nCREATE INDEX `schools_retention_idx` ON `schools` (`retained_from`,`id`);\n-- Only installed in a fresh, single-academy database. No production data is imported.\nALTER TABLE schools ADD COLUMN change_token TEXT NOT NULL DEFAULT '';\nALTER TABLE schools ADD COLUMN last_edit TEXT;\nALTER TABLE schools ADD COLUMN packed_bytes INTEGER NOT NULL DEFAULT 0;\nCREATE TABLE roll_parts (\n  school TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,\n  lane INTEGER NOT NULL, period TEXT NOT NULL,\n  body TEXT NOT NULL CHECK (json_valid(body)),\n  PRIMARY KEY(school,lane,period)\n) WITHOUT ROWID;\nCREATE INDEX sessions_by_expiry ON sessions(expires);\nCREATE INDEX sessions_by_member ON sessions(member);\nCREATE TABLE IF NOT EXISTS parent_calendar_shares (digest TEXT PRIMARY KEY, id TEXT NOT NULL UNIQUE, school TEXT NOT NULL, subject_key TEXT NOT NULL, year INTEGER NOT NULL, label TEXT NOT NULL, snapshot TEXT NOT NULL, expires INTEGER NOT NULL, UNIQUE(school,subject_key,year));\nCREATE TABLE IF NOT EXISTS official_holiday_cache (year INTEGER PRIMARY KEY, payload TEXT NOT NULL DEFAULT '[]', updated INTEGER NOT NULL DEFAULT 0, next_check INTEGER NOT NULL DEFAULT 0, state TEXT NOT NULL DEFAULT 'waiting');\n\nCREATE TABLE onda_install(\n marker TEXT PRIMARY KEY,\n owner TEXT NOT NULL UNIQUE REFERENCES members(id),\n recovery TEXT NOT NULL,\n tries INTEGER DEFAULT 0 NOT NULL,\n until_ms INTEGER DEFAULT 0 NOT NULL\n);\n\nCREATE TABLE IF NOT EXISTS `schedule_reviews` (\n\t`school` text NOT NULL,\n\t`topic` text NOT NULL,\n\t`version` integer NOT NULL,\n\t`updated` integer NOT NULL,\n\t`state` text NOT NULL,\n\tPRIMARY KEY(`school`, `topic`),\n\tFOREIGN KEY (`school`) REFERENCES `schools`(`id`) ON UPDATE no action ON DELETE cascade\n);\n\nCREATE INDEX IF NOT EXISTS `review_updated_idx` ON `schedule_reviews` (`school`,`updated`);\nCREATE TABLE IF NOT EXISTS `teacher_messages` (\n\t`id` text PRIMARY KEY NOT NULL,\n\t`school` text NOT NULL,\n\t`sender` text NOT NULL,\n\t`recipient` text NOT NULL,\n\t`body` text NOT NULL,\n\t`sent` integer NOT NULL,\n\t`confirmed` integer,\n\tFOREIGN KEY (`school`) REFERENCES `schools`(`id`) ON UPDATE no action ON DELETE cascade,\n\tFOREIGN KEY (`sender`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade,\n\tFOREIGN KEY (`recipient`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade\n);\n\nCREATE INDEX IF NOT EXISTS `message_inbox_idx` ON `teacher_messages` (`school`,`recipient`,`confirmed`,`sent`);\nCREATE INDEX IF NOT EXISTS `message_outbox_idx` ON `teacher_messages` (`school`,`sender`,`confirmed`,`sent`);\nCREATE TABLE IF NOT EXISTS onda_book_written (school TEXT PRIMARY KEY);\n",ONDA_REVIEW_SQL="CREATE TABLE IF NOT EXISTS `schedule_reviews` (\n\t`school` text NOT NULL,\n\t`topic` text NOT NULL,\n\t`version` integer NOT NULL,\n\t`updated` integer NOT NULL,\n\t`state` text NOT NULL,\n\tPRIMARY KEY(`school`, `topic`),\n\tFOREIGN KEY (`school`) REFERENCES `schools`(`id`) ON UPDATE no action ON DELETE cascade\n);\n\nCREATE INDEX IF NOT EXISTS `review_updated_idx` ON `schedule_reviews` (`school`,`updated`);",ONDA_MESSAGE_SQL="CREATE TABLE IF NOT EXISTS `teacher_messages` (\n\t`id` text PRIMARY KEY NOT NULL,\n\t`school` text NOT NULL,\n\t`sender` text NOT NULL,\n\t`recipient` text NOT NULL,\n\t`body` text NOT NULL,\n\t`sent` integer NOT NULL,\n\t`confirmed` integer,\n\tFOREIGN KEY (`school`) REFERENCES `schools`(`id`) ON UPDATE no action ON DELETE cascade,\n\tFOREIGN KEY (`sender`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade,\n\tFOREIGN KEY (`recipient`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade\n);\n\nCREATE INDEX IF NOT EXISTS `message_inbox_idx` ON `teacher_messages` (`school`,`recipient`,`confirmed`,`sent`);\nCREATE INDEX IF NOT EXISTS `message_outbox_idx` ON `teacher_messages` (`school`,`sender`,`confirmed`,`sent`);";
const {retentionStart,cleanDueSchools,retentionStatus}=part8;
const {handleBook}=part9;
const {readParentShare,trimCalendar,publicCalendarHeaders}=part7;
                                 
                                     
                                      
                                                                                                 
                                                                   

// All SQL is internal to the application. A batch and the revision check
// share a single synchronous transaction in the school's own SQLite file.
function sqliteAdapter(storage                     )           {
 const sql=storage.sql;
 function prepare(text       ){
  function stmt(args                       ){
   return {bind:(...values                       )=>stmt(values),
    first(){return sql.exec(text,...args).toArray()[0]??null},
    all(){const results=sql.exec(text,...args).toArray();return {results,meta:{size_after:sql.databaseSize}}},
    run(){sql.exec(text,...args).toArray();
     const changes=sql.exec('SELECT changes() AS n').one().n;
     return {meta:{changes,size_after:sql.databaseSize}}
    }
   }
  }
  return stmt([])
 }
 return {prepare,batch:(ops                    )=>storage.transactionSync(()=>ops.map(x=>x.run()))}                         
}
function setup(storage                     ,env        ){
 const sql=storage.sql;
 if(sql.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='onda_install'").toArray().length)return;
 // No public sign-up or first-visitor ownership. Only an operator-supplied
 // deployment secret can initialize a fresh instance. Never re-seed on restart.
 const t          =JSON.parse(env.ONDA_BOOT||'{}');
 if(!/^[A-Z0-9]{3,8}$/.test(t.code)||!/^[-a-z0-9_가-힣]{3,24}$/.test(t.login)||
  typeof t.label!=='string'||!t.label.trim()||t.label.length>40||
  !/^v1\$[a-f0-9-]{36}\$[a-zA-Z0-9+/]{43}=$/.test(t.hash)||!/^[a-f0-9]{32}$/.test(t.marker)||!/^[a-f0-9]{64}$/.test(t.recovery))throw Error('Installer configuration missing');
 const school=t.code.toLowerCase(),id=crypto.randomUUID(),uid='local:'+id,now=Date.now();
 const book={db:[],bookings:[],settings:[],needsSetup:true};
 storage.transactionSync(()=>{
  sql.exec(ONDA_SCHEMA);
  sql.exec('INSERT INTO schools(id,label,book,updated,retained_from) VALUES(?,?,?,?,?)',school,t.label.trim(),JSON.stringify(book),now,retentionStart());
  sql.exec("INSERT INTO members(id,email,uid,school,role,mask,label,stamp,created) VALUES(?,?,?,?,'director',15,'원장님',?,?)",id,uid,uid,school,crypto.randomUUID(),now);
  sql.exec("INSERT INTO logins(member,handle,digest) VALUES(?,?,?)",id,t.code+'/'+t.login,t.hash);
  sql.exec("INSERT INTO onda_install(marker,owner,recovery) VALUES(?,?,?)",t.marker,id,t.recovery)
 })
}
function nextAlarm(now=Date.now()){
 const d=86400000;
 // Korean midnight + 10 minutes.
 return (Math.floor((now+9*3600000-600000)/d)+1)*d-9*3600000+600000
}
class SchoolLedger{
 state                   ;env        ;db           ;
 constructor(state                   ,env        ){
  this.state=state;this.env=env;this.db=sqliteAdapter(state.storage);
  state.blockConcurrencyWhile(async()=>{
   setup(state.storage,env);
   state.storage.sql.exec(ONDA_REVIEW_SQL);
   state.storage.sql.exec(ONDA_MESSAGE_SQL);
   state.storage.sql.exec("CREATE TABLE IF NOT EXISTS onda_book_written (school TEXT PRIMARY KEY);");
   if(await state.storage.getAlarm()===null)await state.storage.setAlarm(nextAlarm())
  })
 }
 async alarm(){
  const storage=this.state.storage;
  try{
   await cleanDueSchools(this.db);
   if(!(await retentionStatus(this.db)).ready)throw Error('Maintenance pending');
   storage.sql.exec('DELETE FROM sessions WHERE expires<=?',Date.now());
   await storage.setAlarm(nextAlarm())
  }catch{
   await storage.setAlarm(Date.now()+15*60000)
  }
 }
 async fetch(req        ){
  const path=new URL(req.url).pathname;
  if(path==='/api/status'&&req.method==='GET'){
   const marker=this.state.storage.sql.exec('SELECT marker FROM onda_install').one().marker;
   const check=await retentionStatus(this.db);
   return Response.json({version:'3.2',marker,ready:check.ready,from:check.from,alarm:(await this.state.storage.getAlarm())!==null},{headers:publicCalendarHeaders})
  }
  if(path==='/api/book'&&req.method==='POST')return handleBook(req,this.db,this.env.KASI_HOLIDAY_SERVICE_KEY);
  if(path==='/api/parent-calendar'&&req.method==='POST'){
   try{
    if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length'))>180)throw Error();
    const text=await req.text();if(text.length>180)throw Error();
    const token=JSON.parse(text)?.token;
    const item=typeof token==='string'?await readParentShare(this.db,token):null;
    const from=retentionStart();
    if(item&&item.year>=+from.slice(0,4))return Response.json(trimCalendar(item,from),{headers:publicCalendarHeaders})
   }catch{return Response.json(null,{status:503,headers:publicCalendarHeaders})}
  }
  return Response.json(null,{status:404,headers:publicCalendarHeaders})
 }
}

return {sqliteAdapter,nextAlarm,SchoolLedger};
})();
// worker.ts
const part11=(()=>{
const {handleBook}=part9;
const {cleanDueSchools,retentionStart,retentionStatus}=part8;
const {publicCalendarHeaders, readParentShare,trimCalendar}=part7;
const {SchoolLedger}=part10;
                                                                                                           
const security={
 'Cache-Control':'private, no-store',
 'X-Content-Type-Options':'nosniff',
 'X-Frame-Options':'DENY',
 'X-Robots-Tag':'noindex,nofollow,noarchive',
 'Referrer-Policy':'no-referrer',
 'Content-Security-Policy':"default-src 'self'; script-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
};
function unavailable(status=404){
 return Response.json(null,{status,headers:publicCalendarHeaders})
}
async function calendar(req        ,db           ){
 try{
  if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length'))>180)return unavailable();
  const raw=await req.text();
  if(raw.length>180)return unavailable();
  const body=JSON.parse(raw);
  const cal=typeof body?.token==='string'?await readParentShare(db,body.token):null;
  const from=retentionStart();
  if(!cal||cal.year<+from.slice(0,4))return unavailable();
  return Response.json(trimCalendar(cal,from),{headers:publicCalendarHeaders})
 }catch{return unavailable(503)}
}
const main={
 async fetch(req        ,env    )                  {
  const url=new URL(req.url),path=url.pathname;
  if(path.startsWith('/api/')){
   const origin=req.headers.get('origin');
   const status=path==='/api/status'&&req.method==='GET';
   if((!status&&req.method!=='POST')||(origin&&origin!==url.origin)||req.headers.get('sec-fetch-site')==='cross-site')return unavailable(403);
   if(!status&&path!=='/api/book'&&path!=='/api/parent-calendar')return unavailable();
   if(env.LEDGER){
    // Keep the edge request small. The per-installation object does the work.
    const ledger=env.LEDGER.get(env.LEDGER.idFromName('school-v1'),{locationHint:'apac'});
    try{return await ledger.fetch(req)}catch{return Response.json({error:'저장소에 연결하지 못했어요. 잠시 뒤 다시 확인해 주세요.'},{status:503,headers:publicCalendarHeaders})}
   }
   if(!env.DB)return unavailable(503);
   if(path==='/api/book')return handleBook(req,env.DB,env.KASI_HOLIDAY_SERVICE_KEY);
   if(path==='/api/parent-calendar')return calendar(req,env.DB);
   return unavailable()
  }
  if(!['GET','HEAD'].includes(req.method))return unavailable(405);
  if(path!=='/'&&path!=='/parent-calendar'&&path!=='/index.html'&&path!=='/parent-calendar.html')return env.ASSETS.fetch(req);
  const asset=await env.ASSETS.fetch(new Request(new URL(path.startsWith('/parent-calendar')?'/parent-calendar.html':'/index.html',url)));
  if(asset.status!==200)return unavailable(503);
  return new Response(req.method==='HEAD'?null:asset.body,{headers:{...security,'content-type':'text/html; charset=utf-8'}})
 },
 async scheduled(_event                    ,env    ){
  await cleanDueSchools(env.DB);
  const status=await retentionStatus(env.DB);
  if(!status.ready)throw Error('Maintenance pending')
 }
};

return {SchoolLedger,default:main};
})();
const SchoolLedger=part11.SchoolLedger;export {SchoolLedger};export default part11.default;
